package it.lucciola.nativo;

import android.content.Context;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import android.view.WindowManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Plugin di Lucciola per Android (LUC-236, voce G; decisione di Chiara: solo schermo acceso e cuffie).
 * - tieniAcceso({si}): lo schermo resta acceso mentre il Timer va (spec strumenti §11.3).
 * - cuffie(): ci sono le cuffie? Serve a "Voce solo con le cuffie" (§14.1), che esiste solo nell'app Android.
 *   Evento "cuffie" ({cuffie}) quando si attaccano o si staccano.
 * Nessuna rete, nessun dato salvato, nessun permesso per le cuffie.
 */
@CapacitorPlugin(name = "LucciolaNativo")
public class LucciolaNativoPlugin extends Plugin {
    private AudioManager audio;
    private AudioDeviceCallback ascolto;

    @Override
    public void load() {
        audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (audio != null) {
            ascolto = new AudioDeviceCallback() {
                @Override public void onAudioDevicesAdded(AudioDeviceInfo[] d) { avvisa(); }
                @Override public void onAudioDevicesRemoved(AudioDeviceInfo[] d) { avvisa(); }
            };
            audio.registerAudioDeviceCallback(ascolto, null);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (audio != null && ascolto != null) audio.unregisterAudioDeviceCallback(ascolto);
    }

    @PluginMethod
    public void tieniAcceso(PluginCall call) {
        final boolean si = Boolean.TRUE.equals(call.getBoolean("si", false));
        getActivity().runOnUiThread(() -> {
            if (si) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    @PluginMethod
    public void cuffie(PluginCall call) {
        JSObject r = new JSObject();
        r.put("cuffie", ciSono());
        call.resolve(r);
    }

    private void avvisa() {
        JSObject r = new JSObject();
        r.put("cuffie", ciSono());
        notifyListeners("cuffie", r);
    }

    /** Cuffie con il filo, USB o Bluetooth. L'altoparlante del telefono no. */
    private boolean ciSono() {
        if (audio == null) return false;
        for (AudioDeviceInfo d : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            switch (d.getType()) {
                case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
                case AudioDeviceInfo.TYPE_WIRED_HEADSET:
                case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP:
                case AudioDeviceInfo.TYPE_USB_HEADSET:
                    return true;
                default:
                    if (Build.VERSION.SDK_INT >= 31 && (d.getType() == AudioDeviceInfo.TYPE_BLE_HEADSET)) return true;
            }
        }
        return false;
    }
}
