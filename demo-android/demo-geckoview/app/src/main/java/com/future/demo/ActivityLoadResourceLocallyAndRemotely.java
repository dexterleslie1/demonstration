package com.future.demo;

import android.os.Bundle;
import android.view.MenuItem;

import org.mozilla.geckoview.GeckoView;

import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import org.mozilla.geckoview.GeckoSession;

public class ActivityLoadResourceLocallyAndRemotely extends AppCompatActivity {

    private GeckoSession session;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setContentView(R.layout.activity_load_resource_locally_and_remotely);
        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main), (v, insets) -> {
            Insets systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom);
            return insets;
        });

        // 隐藏 ActionBar，避免电视遥控器焦点停在标题栏上
        if (getSupportActionBar() != null) {
            getSupportActionBar().hide();
        }

        GeckoView geckoView = findViewById(R.id.geckoView);
        // 加载远程页面
        session = Util.setupGeckoView(this, geckoView,
                "http://" + Util.RemoteHost + ":" + Util.RemotePort + "/");
        geckoView.requestFocus();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            GeckoView geckoView = findViewById(R.id.geckoView);
            if (geckoView != null) {
                geckoView.requestFocus();
            }
        }
    }

    // 处理返回按钮点击事件
    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        if (item.getItemId() == android.R.id.home) {
            // 或者 finish()
            onBackPressed();
            return true;
        }
        return super.onOptionsItemSelected(item);
    }

    @Override
    protected void onDestroy() {
        if (session != null) {
            session.close();
            session = null;
        }
        super.onDestroy();
    }
}
