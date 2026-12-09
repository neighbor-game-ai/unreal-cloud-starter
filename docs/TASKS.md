# Tasks (Optional)

> *Completely optional checklist. Add your own tasks in whatever order fits your project—or delete this file.*

## Now
- [ ] <!-- Next item to build, test, or verify -->

## Next
- [ ] <!-- Follow-up item -->

## Later
- [ ] <!-- Anything to leave for later -->

---

### Cloud Ops Reminders
- Verify modified scenes, levels, and assets are saved before calling `room_stop` (in UE 5.9, confirm `save_current_level()` returned `True`; in Godot 4.7, confirm `godot_editor(op: "save_scene")` succeeded; in Roblox Studio, save under `Documents/Roblox Projects/`).
- Check `room_status` for an active `view_link` user before interrupting or stopping a running room.
- Call `room_stop` when GPU/VM work pauses or finishes.
