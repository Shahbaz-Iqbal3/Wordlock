package com.p2s.wordlock

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.provider.Settings

class MainActivity : Activity() {
    private val store by lazy { Store(this) }

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun render(): Unit = screen {
        val enabled = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
            ?.contains("$packageName/") == true
        text("Accessibility service: ${if (enabled) "Enabled" else "Disabled"}")
        text("Blocked app: ${store.blockedPackage ?: "none"}")
        text("Today: ${if (store.doneToday) "done" else "not done"}")
        button("Open accessibility settings") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        button("Choose app to block") { chooseApp() }
        button("Mark today done") { store.markDone(); render() }
        button("Reset today") { store.reset(); render() }
    }

    private fun chooseApp() {
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val settings = packageManager.resolveActivity(Intent(Settings.ACTION_SETTINGS), 0)?.activityInfo?.packageName
        val apps = packageManager.queryIntentActivities(launcher, 0)
            .map { it.loadLabel(packageManager).toString() to it.activityInfo.packageName }
            .filter { it.second != packageName && it.second != settings && !it.second.contains("dialer") }
            .sortedBy { it.first.lowercase() }
        AlertDialog.Builder(this)
            .setItems(apps.map { it.first }.toTypedArray()) { _, i -> store.blockedPackage = apps[i].second; render() }
            .show()
    }
}
