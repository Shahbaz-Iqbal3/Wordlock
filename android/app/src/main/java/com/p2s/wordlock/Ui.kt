package com.p2s.wordlock

import android.app.Activity
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

fun Activity.screen(build: LinearLayout.() -> Unit) {
    val column = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setPadding(48, 48, 48, 48)
        build()
    }
    setContentView(ScrollView(this).apply {
        fitsSystemWindows = true
        isFillViewport = true
        addView(column)
    })
}

fun LinearLayout.text(value: String) = addView(TextView(context).apply {
    text = value
    textSize = 20f
    gravity = Gravity.CENTER
    setPadding(0, 24, 0, 24)
})

fun LinearLayout.button(label: String, action: () -> Unit) = addView(Button(context).apply {
    text = label
    setOnClickListener { action() }
})
