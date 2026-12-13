package com.avarnic.avasave;

import android.content.Intent;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Receives links shared into avasave from other apps (Instagram, YouTube, Chrome...)
 * and hands them to the web app, which opens the Save sheet prefilled.
 */
@CapacitorPlugin(name = "ShareIntent")
public class ShareIntentPlugin extends Plugin {

    private JSObject pending = null;

    @Override
    public void load() {
        Intent intent = getActivity().getIntent();
        JSObject item = read(intent);
        if (item != null) {
            pending = item;
            // so a reload or rotation doesn't open the same share twice
            getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject item = read(intent);
        if (item == null) return;
        if (hasListeners("shared")) {
            notifyListeners("shared", item, false);
        } else {
            pending = item;
        }
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("item", pending == null ? JSObject.NULL : pending);
        pending = null;
        call.resolve(ret);
    }

    private static JSObject read(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return null;
        String type = intent.getType();
        if (type == null || !type.startsWith("text/")) return null;
        CharSequence text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
        if (text == null || text.toString().trim().isEmpty()) return null;
        JSObject o = new JSObject();
        o.put("text", text.toString());
        String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        if (subject != null) o.put("subject", subject);
        return o;
    }
}
