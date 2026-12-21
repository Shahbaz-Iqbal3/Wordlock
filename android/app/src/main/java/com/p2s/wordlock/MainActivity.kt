package com.p2s.wordlock

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(WordLockPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
