package com.p2s.wordlock

import android.app.Activity
import android.graphics.Color
import android.view.Gravity
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

val BRAND = Color.parseColor("#0B6E5B")

fun Activity.screen(build: LinearLayout.() -> Unit) {
    val column = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setPadding(48, 48, 48, 48)
        addView(ImageView(context).apply { setImageResource(R.drawable.ic_launcher_foreground) }, LinearLayout.LayoutParams(360, 360))
        build()
    }
    setContentView(ScrollView(this).apply {
        setBackgroundColor(BRAND)
        fitsSystemWindows = true
        isFillViewport = true
        addView(column)
    })
}

fun LinearLayout.text(value: String) = addView(TextView(context).apply {
    text = value
    textSize = 22f
    setTextColor(Color.WHITE)
    gravity = Gravity.CENTER
    setPadding(0, 24, 0, 24)
})

fun LinearLayout.button(label: String, action: () -> Unit) = addView(Button(context).apply {
    text = label
    setOnClickListener { action() }
})
