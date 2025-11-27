# Quick Start Guide 🚀

## Step 1: Set up Supabase (5 minutes)

1. Go to [supabase.com](https://supabase.com) and sign up
2. Click "New Project"
3. Fill in project details and wait for setup to complete

## Step 2: Create Database Table

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy and paste this SQL:

```sql
CREATE TABLE game_rooms (
    id BIGSERIAL PRIMARY KEY,
    room_code TEXT UNIQUE NOT NULL,
    host_id TEXT NOT NULL,
    players JSONB DEFAULT '{}'::jsonb,
    game_state TEXT DEFAULT 'waiting',
    card_order TEXT[] DEFAULT ARRAY[]::TEXT[],
    current_turn TEXT,
    matched_cards INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    flipped_cards INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all operations for game_rooms"
ON game_rooms FOR ALL USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE game_rooms;
```

4. Click "Run" to execute

## Step 3: Get Your Credentials

1. Go to **Settings** > **API** in your Supabase dashboard
2. Copy your **Project URL**
3. Copy your **anon/public key**

## Step 4: Configure the Game

1. Copy `config.template.js` to `config.js`:
   ```bash
   cp config.template.js config.js
   ```

2. Open `config.js` and replace the placeholders:
   ```javascript
   const SUPABASE_CONFIG = {
       url: 'https://your-project.supabase.co',  // Your Project URL
       anonKey: 'your-anon-key-here'              // Your anon key
   };
   ```

## Step 5: Run the Game

Open `index.html` in your browser, or use a local server:

```bash
# Python 3
python3 -m http.server 8000

# Node.js
npx http-server -p 8000
```

Then visit `http://localhost:8000`

## You're Done! 🎉

- Click "Create Room" to host a game
- Share the 6-character code with friends
- They can join by entering the code
- Start the game and have fun!

## Troubleshooting

**"Failed to create room"**
- Check that your Supabase URL and key are correct in `config.js`
- Verify the `game_rooms` table exists in your database

**"Room not found"**
- Make sure the room code is entered correctly (6 characters)
- Check that the host hasn't left the room

**Game not updating**
- Ensure Realtime is enabled for the `game_rooms` table
- Check browser console for errors
- Verify your Supabase project is active

Need help? Check the full README.md for more details!
