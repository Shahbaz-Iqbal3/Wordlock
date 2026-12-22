package com.p2s.wordlock

import android.app.Activity
import android.content.Intent

class BlockActivity : Activity() {
    override fun onResume() {
        super.onResume()
        if (Store(this).doneToday) return finish()
        screen {
            val store = Store(this@BlockActivity)
            text("Apps Locked\nComplete today’s ${store.goal} words in WordLock to unlock your apps.")
            text("Progress  ${store.count} / ${store.goal}")
            button("Open WordLock") {
                startActivity(Intent(this@BlockActivity, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                finish()
            }
        }
    }

    // Back goes home, not into the blocked app.
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = goHome()

    private fun goHome() {
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
