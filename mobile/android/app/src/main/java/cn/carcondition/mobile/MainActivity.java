package cn.carcondition.mobile;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle state) {
        registerPlugin(WindowPinPlugin.class);
        super.onCreate(state);
        // Android 15 的三键导航可能沿用启动窗口的浅色对比度。
        getWindow().setBackgroundDrawableResource(R.color.obsidian);
    }
}
