package com.p2s.wordlock

import android.content.Intent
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
