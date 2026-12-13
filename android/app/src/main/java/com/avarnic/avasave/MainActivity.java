package com.avarnic.avasave;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    // status bar and gesture bar heights in CSS px, handed to the web app as --ins-top / --ins-bottom
    private int insTop = 0;
    private int insBottom = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShareIntentPlugin.class);
        super.onCreate(savedInstanceState);

        WebView webView = getBridge().getWebView();

        // By default the WebView multiplies every font by the phone's font size setting.
        // That blew the whole layout up past the design, so keep text at exactly 100%.
        webView.getSettings().setTextZoom(100);

        // Draw edge to edge (behind the status bar and the gesture bar), like the design.
        // The web app pads itself with the insets passed in below.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            getWindow().setNavigationBarContrastEnforced(false);
            getWindow().setStatusBarContrastEnforced(false);
        }
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(true);
        bars.setAppearanceLightNavigationBars(true);

        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
            Insets sys = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean keyboard = insets.isVisible(WindowInsetsCompat.Type.ime()) && ime.bottom > sys.bottom;

            // With edge to edge, Android no longer resizes the app for the keyboard.
            // Shrink the web view ourselves so the field being typed in stays visible.
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
            int bottom = keyboard ? ime.bottom : 0;
            if (lp.bottomMargin != bottom || lp.leftMargin != sys.left || lp.rightMargin != sys.right) {
                lp.bottomMargin = bottom;
                lp.leftMargin = sys.left;
                lp.rightMargin = sys.right;
                v.setLayoutParams(lp);
            }

            float d = getResources().getDisplayMetrics().density;
            insTop = Math.round(sys.top / d);
            insBottom = keyboard ? 0 : Math.round(sys.bottom / d);
            pushInsets();
            return WindowInsetsCompat.CONSUMED;
        });

        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView view) {
                pushInsets();
            }
        });
    }

    private void pushInsets() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;
        String js =
            "(function(){var s=document.documentElement.style;" +
            "s.setProperty('--ins-top','" + insTop + "px');" +
            "s.setProperty('--ins-bottom','" + insBottom + "px');})()";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }
}
