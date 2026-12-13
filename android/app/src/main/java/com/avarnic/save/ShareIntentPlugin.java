package com.avarnic.save;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.UUID;

/**
 * "Share to avasave" from other apps (Instagram, YouTube, Chrome, Gallery...).
 * Links and text arrive as text. Photos and videos are copied into the app's own storage,
 * so the save keeps working after the other app forgets them. Nothing leaves the phone.
 */
@CapacitorPlugin(name = "ShareIntent")
public class ShareIntentPlugin extends Plugin {

    private static final long MAX_BYTES = 300L * 1024 * 1024; // skip anything bigger than 300 MB

    // a share that came in before the web app was listening
    private JSObject pending = null;
    private PluginCall waiting = null;
    private boolean working = false;

    @Override
    public void load() {
        Intent intent = getActivity().getIntent();
        if (isShare(intent)) {
            // so a reload or rotation doesn't open the same share twice
            getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
            handle(intent);
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (isShare(intent)) handle(intent);
    }

    /** the web app asks once at start for a share that opened the app */
    @PluginMethod
    public void getPending(PluginCall call) {
        synchronized (this) {
            if (working) {
                // still copying a photo or video: answer when it's ready
                call.setKeepAlive(true);
                waiting = call;
                return;
            }
            JSObject ret = new JSObject();
            ret.put("item", pending == null ? JSObject.NULL : pending);
            pending = null;
            call.resolve(ret);
        }
    }

    /** open a shared photo or video in the phone's viewer */
    @PluginMethod
    public void openFile(PluginCall call) {
        String path = call.getString("path");
        String mime = call.getString("mime", "*/*");
        File f = path == null ? null : new File(path);
        if (f == null || !f.exists() || !isOurs(f)) {
            call.reject("missing");
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(uri, mime);
            view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(view);
            call.resolve();
        } catch (Exception e) {
            call.reject("no app");
        }
    }

    /** remove a shared file (and its preview) when its save is deleted */
    @PluginMethod
    public void deleteFile(PluginCall call) {
        String path = call.getString("path");
        if (path != null) {
            File f = new File(path);
            if (isOurs(f)) {
                //noinspection ResultOfMethodCallIgnored
                f.delete();
                //noinspection ResultOfMethodCallIgnored
                new File(path + ".jpg").delete();
            }
        }
        call.resolve();
    }

    private File sharedDir() {
        File d = new File(getContext().getFilesDir(), "shared");
        //noinspection ResultOfMethodCallIgnored
        d.mkdirs();
        return d;
    }

    private boolean isOurs(File f) {
        try {
            return f.getCanonicalPath().startsWith(sharedDir().getCanonicalPath() + File.separator);
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean isShare(Intent intent) {
        if (intent == null) return false;
        String a = intent.getAction();
        return Intent.ACTION_SEND.equals(a) || Intent.ACTION_SEND_MULTIPLE.equals(a);
    }

    private void handle(Intent intent) {
        final String text = str(intent.getCharSequenceExtra(Intent.EXTRA_TEXT));
        final String subject = str(intent.getCharSequenceExtra(Intent.EXTRA_SUBJECT));
        final ArrayList<Uri> uris = streams(intent);
        final String type = intent.getType();
        if (text.isEmpty() && uris.isEmpty()) return;

        synchronized (this) {
            working = true;
        }
        new Thread(() -> {
            JSObject item = new JSObject();
            item.put("text", text);
            if (!subject.isEmpty()) item.put("subject", subject);
            JSArray files = new JSArray();
            int skipped = 0;
            for (Uri u : uris) {
                JSObject f = copy(u, type);
                if (f != null) files.put(f);
                else skipped++;
            }
            item.put("files", files);
            item.put("skipped", skipped);
            deliver(item);
        }, "avasave-share").start();
    }

    private void deliver(JSObject item) {
        synchronized (this) {
            working = false;
            if (waiting != null) {
                JSObject ret = new JSObject();
                ret.put("item", item);
                waiting.resolve(ret);
                waiting.setKeepAlive(false);
                getBridge().releaseCall(waiting);
                waiting = null;
                return;
            }
            if (hasListeners("shared")) {
                notifyListeners("shared", item, false);
            } else {
                pending = item;
            }
        }
    }

    @SuppressWarnings("deprecation")
    private static ArrayList<Uri> streams(Intent intent) {
        ArrayList<Uri> out = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND_MULTIPLE.equals(intent.getAction())) {
                ArrayList<Uri> list = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class)
                    : intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (list != null) for (Uri u : list) if (u != null) out.add(u);
            } else {
                Uri u = Build.VERSION.SDK_INT >= 33
                    ? intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class)
                    : intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) out.add(u);
            }
        } catch (Exception ignored) {
            // a bad extra from the other app: fall back to ClipData below
        }
        if (out.isEmpty()) {
            ClipData clip = intent.getClipData();
            if (clip != null) {
                for (int i = 0; i < clip.getItemCount(); i++) {
                    Uri u = clip.getItemAt(i).getUri();
                    if (u != null) out.add(u);
                }
            }
        }
        return out;
    }

    /** copy one shared photo or video into files/shared/, with a small preview for videos */
    private JSObject copy(Uri uri, String intentType) {
        ContentResolver cr = getContext().getContentResolver();
        String mime = null;
        try {
            mime = cr.getType(uri);
        } catch (Exception ignored) {
            // use the type the other app gave
        }
        if (mime == null || mime.equals("*/*")) mime = intentType;
        if (mime == null) mime = "";
        boolean image = mime.startsWith("image/");
        boolean video = mime.startsWith("video/");
        if (!image && !video) return null;

        String name = "";
        long size = -1;
        try (Cursor c = cr.query(uri, new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                if (!c.isNull(0)) name = c.getString(0);
                if (!c.isNull(1)) size = c.getLong(1);
            }
        } catch (Exception ignored) {
            // some apps don't answer; the copy still works
        }
        if (size > MAX_BYTES) return null;

        String ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
        if (ext == null) ext = image ? "jpg" : "mp4";
        File out = new File(sharedDir(), UUID.randomUUID().toString() + "." + ext);
        long total = 0;
        try (InputStream in = cr.openInputStream(uri); OutputStream os = new FileOutputStream(out)) {
            if (in == null) throw new Exception("no stream");
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > MAX_BYTES) throw new Exception("too big");
                os.write(buf, 0, n);
            }
        } catch (Exception e) {
            //noinspection ResultOfMethodCallIgnored
            out.delete();
            return null;
        }

        JSObject f = new JSObject();
        f.put("path", out.getAbsolutePath());
        f.put("mime", mime);
        f.put("name", name);
        if (video) {
            String thumb = videoThumb(out);
            if (thumb != null) f.put("thumb", thumb);
        } else {
            f.put("thumb", out.getAbsolutePath());
        }
        return f;
    }

    private static String videoThumb(File video) {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(video.getAbsolutePath());
            Bitmap b = r.getFrameAtTime(1_000_000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC);
            if (b == null) b = r.getFrameAtTime();
            if (b == null) return null;
            File t = new File(video.getAbsolutePath() + ".jpg");
            try (OutputStream os = new FileOutputStream(t)) {
                b.compress(Bitmap.CompressFormat.JPEG, 85, os);
            }
            return t.getAbsolutePath();
        } catch (Exception e) {
            return null;
        } finally {
            try {
                r.release();
            } catch (Exception ignored) {
                // nothing to do
            }
        }
    }

    private static String str(CharSequence c) {
        return c == null ? "" : c.toString().trim();
    }
}
