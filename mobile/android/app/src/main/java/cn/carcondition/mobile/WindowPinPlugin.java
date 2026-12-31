package cn.carcondition.mobile;

import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import javax.crypto.Cipher;

@CapacitorPlugin(name = "WindowPin")
public class WindowPinPlugin extends Plugin {
    private static final String ALIAS = "carcondition.window.pin.v1";
    private static final String STORE = "AndroidKeyStore";
    private static final String RSA = "RSA/ECB/PKCS1Padding";
    private CancellationSignal active;

    private boolean available() {
        return Build.VERSION.SDK_INT >= 30 && getContext().getSystemService(BiometricManager.class)
            .canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(new JSObject().put("available", available()));
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        if (!available()) {
            call.reject("请先在系统设置中录入指纹");
            return;
        }
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, STORE);
            generator.initialize(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(2048)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_PKCS1)
                .setUserAuthenticationRequired(true)
                .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
                .setInvalidatedByBiometricEnrollment(true)
                .build());
            byte[] encoded = generator.generateKeyPair().getPublic().getEncoded();
            call.resolve(new JSObject().put("publicKey", Base64.encodeToString(encoded, Base64.NO_WRAP)));
        } catch (Exception error) {
            call.reject("无法启用指纹保护");
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        try {
            KeyStore store = KeyStore.getInstance(STORE);
            store.load(null);
            store.deleteEntry(ALIAS);
            call.resolve();
        } catch (Exception error) {
            call.reject("未能清除指纹密钥");
        }
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        if (!available()) {
            call.reject("指纹验证不可用，请手动输入");
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (active != null) {
                call.reject("正在验证，请勿重复操作");
                return;
            }
            try {
                KeyStore store = KeyStore.getInstance(STORE);
                store.load(null);
                Cipher unlock = Cipher.getInstance(RSA);
                unlock.init(Cipher.DECRYPT_MODE, store.getKey(ALIAS, null));
                byte[] wrapped = Base64.decode(call.getString("wrapped"), Base64.DEFAULT);
                byte[] encoded = Base64.decode(call.getString("publicKey"), Base64.DEFAULT);
                Cipher transport = Cipher.getInstance(RSA);
                transport.init(Cipher.ENCRYPT_MODE, KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(encoded)));
                BiometricPrompt prompt = new BiometricPrompt.Builder(getActivity())
                    .setTitle("验证实车操作")
                    .setSubtitle(call.getString("operation"))
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                    .setConfirmationRequired(true)
                    .setNegativeButton("取消", getContext().getMainExecutor(), (dialog, button) -> {
                        active = null;
                        call.reject("已取消验证，未发送指令");
                    }).build();
                active = new CancellationSignal();
                prompt.authenticate(new BiometricPrompt.CryptoObject(unlock), active, getContext().getMainExecutor(),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationError(int code, CharSequence message) {
                            active = null;
                            call.reject("验证未完成，未发送指令");
                        }

                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            if (active == null || active.isCanceled()) return;
                            active = null;
                            byte[] plain = null;
                            try {
                                plain = result.getCryptoObject().getCipher().doFinal(wrapped);
                                if (plain.length != 6) throw new IllegalArgumentException();
                                for (byte digit : plain) if (digit < '0' || digit > '9') throw new IllegalArgumentException();
                                byte[] encrypted = transport.doFinal(plain);
                                call.resolve(new JSObject().put("ciphertext", Base64.encodeToString(encrypted, Base64.NO_WRAP)));
                            } catch (Exception error) {
                                call.reject("已保存的车控码不可用，请手动输入");
                            } finally {
                                if (plain != null) Arrays.fill(plain, (byte) 0);
                            }
                        }
                    });
            } catch (Exception error) {
                active = null;
                call.reject("指纹保护已失效，请重新输入车控码");
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (active != null) active.cancel();
    }
}
