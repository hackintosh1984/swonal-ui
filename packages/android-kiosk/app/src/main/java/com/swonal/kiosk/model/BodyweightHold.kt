package com.swonal.kiosk.model

import java.util.Locale

/**
 * A routine step the lifter does off the cables, with a description card and a countdown.
 *
 * The card is an inline header, not a dialog, so WEIGHT OFF stays on screen. While the step is
 * current the motor is asked for the minimum cable load in standard mode. That is the lightest
 * accidental engage, and it is only sent through the existing weight-off path. The countdown
 * reaching zero does not advance the routine: the next step may be a cable exercise.
 */
object BodyweightHold {
    const val MAX_SECONDS = 3600

    fun clampSeconds(raw: Int): Int = raw.coerceIn(0, MAX_SECONDS)

    /** Bodyweight, off the machine, or tracked by time. A cable move with a stray duration is not one. */
    fun isBodyweightMove(exercise: Exercise): Boolean {
        val accessory = exercise.accessory.trim().uppercase(Locale.US)
        return accessory == Accessories.BODYWEIGHT ||
            exercise.place == ExerciseFields.PLACE_OFF_TONAL ||
            exercise.tracking == ExerciseFields.TRACKING_TIME
    }

    fun showsCard(exercise: Exercise, durationSeconds: Int): Boolean =
        isBodyweightMove(exercise) && clampSeconds(durationSeconds) > 0

    fun description(notes: String?): String {
        val text = notes?.trim().orEmpty()
        return if (text.isEmpty()) {
            "Bodyweight. Step away from the cables and leave the weight off."
        } else {
            text
        }
    }

    data class MotorLoad(val weightLb: Double, val mode: String, val modifierPct: Int)

    /**
     * The load to send for this step. A hold is always the minimum cable weight, standard mode,
     * modifier 0, whatever weight the routine item stored. Anything else keeps the cable load.
     */
    fun motorLoad(
        exercise: Exercise?,
        durationSeconds: Int,
        cableWeightLb: Double,
        mode: String,
        modifierPct: Int
    ): MotorLoad {
        if (exercise != null && showsCard(exercise, durationSeconds)) {
            return MotorLoad(Units.MIN_WEIGHT_LB, "standard", 0)
        }
        return MotorLoad(cableWeightLb, mode, modifierPct)
    }
}
