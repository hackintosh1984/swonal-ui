package com.swonal.kiosk.model

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class BodyweightHoldTest {
    private fun move(
        accessory: String = "HANDLES",
        place: String = ExerciseFields.PLACE_TONAL,
        tracking: String = ExerciseFields.TRACKING_REPS,
        notes: String? = null
    ) = Exercise(
        id = "e",
        name = "Plank",
        muscleGroup = "Core",
        accessory = accessory,
        place = place,
        tracking = tracking,
        notes = notes
    )

    @Test
    fun `a timed bodyweight step shows the card and loads the minimum`() {
        val plank = move(
            accessory = " bodyweight ",
            place = ExerciseFields.PLACE_OFF_TONAL,
            tracking = ExerciseFields.TRACKING_TIME,
            notes = "  Brace.  "
        )
        assertTrue(BodyweightHold.showsCard(plank, 30))
        assertEquals("Brace.", BodyweightHold.description(plank.notes))
        val load = BodyweightHold.motorLoad(plank, 30, 80.0, "eccentric", 20)
        assertEquals(Units.MIN_WEIGHT_LB, load.weightLb, 0.0)
        assertEquals("standard", load.mode)
        assertEquals(0, load.modifierPct)
        assertTrue(BodyweightHold.showsCard(move(place = ExerciseFields.PLACE_OFF_TONAL), 20))
        assertTrue(BodyweightHold.showsCard(move(tracking = ExerciseFields.TRACKING_TIME), 20))
    }

    @Test
    fun `zero duration and cable moves stay on the programmed load`() {
        assertFalse(BodyweightHold.showsCard(move(accessory = Accessories.BODYWEIGHT), 0))
        val bench = move()
        assertFalse(BodyweightHold.showsCard(bench, 45))
        val load = BodyweightHold.motorLoad(bench, 45, 80.0, "chains", 25)
        assertEquals(80.0, load.weightLb, 0.0)
        assertEquals("chains", load.mode)
        assertEquals(25, load.modifierPct)
        assertEquals(
            "Bodyweight. Step away from the cables and leave the weight off.",
            BodyweightHold.description("  ")
        )
    }

    @Test
    fun `flatten copies the hold duration and old blocks decode as zero`() {
        val straight = listOf(
            WorkoutBlock(items = listOf(WorkoutBlockItem(exerciseId = "e", sets = 2, durationSeconds = 45)))
        )
        assertEquals(listOf(45, 45), Units.flattenTemplateBlocks(straight).map { it.durationSeconds })
        val superset = listOf(
            WorkoutBlock(
                blockType = "SUPERSET",
                items = listOf(
                    WorkoutBlockItem(exerciseId = "a", sets = 1, durationSeconds = 20),
                    WorkoutBlockItem(exerciseId = "b", sets = 1)
                )
            )
        )
        assertEquals(listOf(20, 0), Units.flattenTemplateBlocks(superset).map { it.durationSeconds })
        val legacy = SwonalJson.decodeFromString<List<WorkoutBlock>>(
            """[{"blockType":"STRAIGHT_SET","items":[{"exerciseId":"e","sets":1,"targetReps":10,"targetWeightLb":25.0}]}]"""
        )
        assertEquals(0, legacy[0].items[0].durationSeconds)
        assertEquals(0, Units.flattenTemplateBlocks(legacy)[0].durationSeconds)
    }

    @Test
    fun `duration is capped at one hour`() {
        assertEquals(3600, BodyweightHold.clampSeconds(9000))
        assertEquals(0, BodyweightHold.clampSeconds(-4))
    }
}
