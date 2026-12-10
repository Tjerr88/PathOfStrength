'use strict';
// Only app-owned program data belongs in backups and program resets.
// Device-local acknowledgement and introduction flags stay on this device.
const programStorage = (() => {
  const types = Object.freeze({
    "pos_exercise_loads_v1": "object",
    "pos_reminders_v1": "object",
    "pos_pending_extras_v1": "object",
    "pos_heaviest_bell_v1": "text",
    "pos_monthly_v1": "object",
    "pos_challenge_v1": "object",
    "pos_kb_pattern_cycle_v1": "object",
    "pos_zone2_cycle_v1": "text",
    "pos_practice_format_v1": "object",
    "pos_preferences_v1": "object",
    "pos_rotation_v1": "object",
    "pos_equipment_v1": "object",
    "dtt_memory_v3": "object",
    "dtt_active_v2": "object",
    "dtt_day_v2": "object",
    "dtt_train_count_v1": "object",
    "cw_progression_full_count_v1": "object",
    "dtt_full_streak_v1": "object",
    "cw_practice_mode_v1": "text",
    "cw_training_style_v1": "text",
    "cw_kb_only_v1": "text",
    "cw_hypertrophy_queue_v1": "object",
    "cw_bell_level_v1": "text",
    "wotb_start_calibration_v1": "text",
    "wotb_onboarding_v1": "text",
    "wotb_zen_seconds_v1": "text",
    "wotb_exercise_settings_v1": "object",
    "wotb_benchmark_cycle_v2": "object",
    "wotb_benchmark_history_v2": "array",
    "wotb_benchmark_draft_v2": "object",
    "wotb_benchmark_nudge_v2": "text",
    "wotb_current_bell_kg_v2": "text",
    "wotb_benchmark_rest_until_v2": "text",
    "wotb_calibration_history_v2": "array",
    "wotb_circuit_minutes_v1": "text",
    "wotb_workdays_v1": "array",
    "wotb_workday_override_v1": "object",
    "wotb_logbook_v1": "array",
    "wotb_cycle_focus_v3": "text",
    "wotb_focus_pending_v3": "text",
    "wotb_last_training_v1": "text",
    "wotb_last_recovery_v1": "text",
    "dtt_pull_mode_v1": "text",
    "pos_finisher_minutes_v1": "text",
    "pos_finisher_rotation_v1": "object"
});
  const keys = Object.keys(types);
  function capture() {
    const data = {};
    for (const key of keys) {
      const value = localStorage.getItem(key);
      if (value !== null) data[key] = value;
    }
    return data;
  }
  function clear() {
    for (const key of keys) localStorage.removeItem(key);
    localStorage.removeItem("pos_capacity_rhythm_v1");
    localStorage.removeItem("pos_capacity_bell_v1");
    localStorage.removeItem("cw_lesson_day_v3");
    localStorage.removeItem("cw_lesson_today_v3");
    localStorage.removeItem("cw_lessons_bag_v4");
  }
  function replace(data) {
    clear();
    for (const key of keys) {
      if (Object.hasOwn(data, key)) localStorage.setItem(key, data[key]);
    }
  }
  return Object.freeze({types, capture, clear, replace});
})();
