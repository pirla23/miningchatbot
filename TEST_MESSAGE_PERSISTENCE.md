# Message Persistence Fix - Test Plan

## Quick Test (5 minutes)

### Step 1: Start Server ✓
```bash
npm run dev
```

Expected logs:
```
◇ injected env (13) from .env
[Supabase] Cloud sync disabled - local DB is authoritative
Mounted Vite development hot-middleware.
Zerelion Portal listening at: http://localhost:3001
```

### Step 2: Open http://localhost:3001 in Browser

### Step 3: Send Message with Image

1. Click the **paperclip icon** in the input box
2. Select an image file (any image will do)
3. Type a question, e.g.: "What do you see in this image?"
4. Click **Send** or press Enter

### Step 4: Watch Server Logs

You should see:
```
[Database] ✓ Local database saved         ← User message saved
[Groq Vision] Image attachment detected
[Groq Vision] Processing image with model: meta-llama/llama-4-scout-17b-16e-instruct
[Database] ✓ Local database saved         ← AI response saved
[Supabase] Initiating non-blocking cloud backup...
[Supabase] ✅ Optional cloud backup successful
  OR
[Supabase] ⚠️ Local DB active (cloud unavailable)  ← This is FINE, data is safe locally
```

### Step 5: Reload Page (Browser Refresh)

1. Press **F5** or **Ctrl+R** to reload
2. Messages should appear in the chat ✓

### Step 6: Check Local Database

Open `mining_database.json` in any text editor:
- You should see your message
- You should see the AI response
- Both should be in the `messages` array of your session

## Expected Behavior

| Action | Before Fix | After Fix |
|--------|-----------|-----------|
| Send message | ✓ Appears | ✓ Appears |
| Response appears | ✓ Appears | ✓ Appears |
| Page reload | ✗ Messages gone | ✓ Messages stay |
| Response time | Slow (30s+) | Fast (<2s) |
| Server logs | Timeout errors | Background backup |

## What You Should NOT See

You should **NOT** see:
- `[Supabase] Backup timeout - continuing with local database` repeatedly blocking chat
- Messages disappearing after reload
- Chat being unresponsive for 30+ seconds

## If Something Goes Wrong

### Messages disappear after reload:
1. Stop the server (`Ctrl+C`)
2. Check `mining_database.json` exists and has content
3. Restart server: `npm run dev`
4. Try again

### Slow response time:
- Check if CPU/Memory is maxed out
- Check if network is slow
- Local DB should respond in <100ms

### Image upload fails:
- Check browser console (F12) for errors
- Make sure image file is < 50MB
- Check `.env` has `GROQ_VISION_MODEL` set correctly

## Verification Checklist

- [ ] Server starts without errors
- [ ] Can send messages
- [ ] Can upload images
- [ ] AI responds to messages
- [ ] Messages persist after page reload
- [ ] No timeout errors blocking chat
- [ ] Response time is fast (<2 seconds)
- [ ] Server logs show non-blocking backup

## Expected Server Log Pattern

```
[Supabase] Cloud sync disabled - local DB is authoritative
Zerelion Portal listening at: http://localhost:3001

USER SENDS MESSAGE:
[Database] ✓ Local database saved
[Groq] Attempting model: llama-3.1-8b-instant
[Groq] SUCCESS with model: llama-3.1-8b-instant
[Database] ✓ Local database saved
[Supabase] Initiating non-blocking cloud backup...
[Supabase] ✅ Optional cloud backup successful

USER RELOADS PAGE:
SESSION LOADS FROM LOCAL DATABASE ✓
Messages appear immediately ✓
```

## Success Indicators

✓ **You'll know it's working when:**
1. Chat responses are fast (< 2 seconds)
2. Messages don't disappear after reload
3. Server logs show "Cloud sync disabled"
4. No blocking timeout messages
5. mining_database.json has your recent conversations

---

**If all checks pass, the fix is working! 🎉**
