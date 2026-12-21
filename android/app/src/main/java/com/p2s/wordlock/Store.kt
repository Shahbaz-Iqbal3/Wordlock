package com.p2s.wordlock

import android.content.Context
import java.time.LocalDate

class Store(context: Context) {
    private val prefs = context.getSharedPreferences("wordlock", Context.MODE_PRIVATE)

    var blockedPackage: String?
        get() = prefs.getString("blocked", null)
        set(value) = prefs.edit().putString("blocked", value).apply()

    // ISO dates sort as text; ">=" stops a backward timezone change from re-locking.
    val doneToday: Boolean
        get() = (prefs.getString("done", "") ?: "") >= LocalDate.now().toString()

    fun markDone() = prefs.edit().putString("done", LocalDate.now().toString()).apply()
    fun reset() = prefs.edit().remove("done").apply()
}
