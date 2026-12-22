package com.p2s.wordlock

import android.content.Context
import java.time.LocalDate

class Store(context: Context) {
    private val prefs = context.getSharedPreferences("wordlock", Context.MODE_PRIVATE)

    var blocked: Set<String>
        get() = prefs.getStringSet("blockedApps", emptySet())!!.toSet()
        set(value) = prefs.edit().putStringSet("blockedApps", value).apply()

    // ISO dates sort as text; ">=" stops a backward timezone change from re-locking.
    val doneToday: Boolean
        get() = (prefs.getString("done", "") ?: "") >= LocalDate.now().toString()

    fun setDone(date: String, count: Int, goal: Int) = prefs.edit().putString("done", date).putInt("count", count).putInt("goal", goal).apply()
    val count: Int get() = prefs.getInt("count", 0)
    val goal: Int get() = prefs.getInt("goal", 10)
    var enabled: Boolean
        get() = prefs.getBoolean("enabled", true)
        set(v) = prefs.edit().putBoolean("enabled", v).apply()
}
