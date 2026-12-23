package com.p2s.wordlock

import android.content.Intent
import android.media.AudioAttributes
import android.speech.tts.TextToSpeech
import java.util.Locale
import android.provider.Settings
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "WordLock")
class WordLockPlugin : Plugin() {
    private val store by lazy { Store(context) }
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    @PluginMethod
    fun speak(call: PluginCall) {
        val text = call.getString("text") ?: return call.reject("text required")
        val locale = if (call.getString("lang") == "ar") Locale.forLanguageTag("ar") else Locale.US
        fun say(engine: TextToSpeech) {
            val r = engine.setLanguage(locale)
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED)
                return call.reject("This voice is not installed. Add it in Settings > Text-to-speech output.")
            engine.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "wordlock")
            call.resolve()
        }
        val ready = tts
        if (ready != null && ttsReady) return say(ready)
        tts = TextToSpeech(context) { status ->
            val engine = tts
            if (status == TextToSpeech.SUCCESS && engine != null) { ttsReady = true; say(engine) }
            else call.reject("Text-to-speech is not available on this phone.")
        }
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
            ?.contains("${context.packageName}/") == true
        call.resolve(JSObject().put("enabled", enabled).put("blocked", JSArray(store.blocked.toList())))
    }

    @PluginMethod
    fun getApps(call: PluginCall) {
        val pm = context.packageManager
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val settings = pm.resolveActivity(Intent(Settings.ACTION_SETTINGS), 0)?.activityInfo?.packageName
        val apps = JSArray()
        pm.queryIntentActivities(launcher, 0)
            .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
            .filter { it.first != context.packageName && it.first != settings && !it.first.contains("dialer") }
            .distinctBy { it.first }
            .sortedBy { it.second.lowercase() }
            .forEach { apps.put(JSObject().put("id", it.first).put("name", it.second)) }
        call.resolve(JSObject().put("apps", apps))
    }

    @PluginMethod
    fun setBlocked(call: PluginCall) {
        val ids = call.getArray("ids") ?: return call.reject("ids required")
        store.blocked = ids.toList<String>().toSet()
        call.resolve()
    }

    @PluginMethod
    fun setDone(call: PluginCall) {
        store.setDone(call.getString("date") ?: "", call.getInt("count") ?: 0, call.getInt("goal") ?: 10)
        call.resolve()
    }

    @PluginMethod
    fun setEnabled(call: PluginCall) {
        store.enabled = call.getBoolean("enabled") ?: true
        call.resolve()
    }

    @PluginMethod
    fun openAccessibilitySettings(call: PluginCall) {
        activity.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
        call.resolve()
    }
}
