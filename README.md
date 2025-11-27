# Match Cards - Multiplayer Memory Game 🎮

A beautiful, responsive multiplayer memory matching card game built with Supabase Realtime.

## Features ✨

- **Multiplayer Gameplay** - Play with friends in real-time
- **Room System** - Create or join rooms with 6-character codes
- **Turn-Based** - Players take turns finding matching pairs
- **Score Tracking** - Track each player's matches
- **Real-time Sync** - All game actions sync instantly via Supabase
- **Responsive Design** - Works perfectly on mobile and desktop
- **Sound Effects** - Audio feedback for game actions
- **Beautiful UI** - Modern, premium design with smooth animations

## Setup Instructions 🚀

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Wait for the project to finish setting up

### 2. Create the Database Table

In your Supabase project dashboard:

1. Go to the **SQL Editor**
2. Run this SQL command to create the `game_rooms` table:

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

-- Enable Row Level Security
ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (for simplicity)
CREATE POLICY "Enable all operations for game_rooms"
ON game_rooms
FOR ALL
USING (true)
WITH CHECK (true);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE game_rooms;
```

### 3. Configure the Application

1. In your Supabase project dashboard, go to **Settings** > **API**
2. Copy your **Project URL** and **anon/public key**
3. Open `config.js` in this project
4. Replace the placeholder values:

```javascript
const SUPABASE_CONFIG = {
    url: 'YOUR_PROJECT_URL_HERE',  // e.g., 'https://xxxxx.supabase.co'
    anonKey: 'YOUR_ANON_KEY_HERE'
};
```

### 4. Run the Game

Simply open `index.html` in your web browser! No build process required.

For local development, you can use a simple HTTP server:

```bash
# Using Python 3
python3 -m http.server 8000

# Using Node.js (install http-server first: npm install -g http-server)
http-server -p 8000

# Using PHP
php -S localhost:8000
```

Then visit `http://localhost:8000` in your browser.

## How to Play 🎯

### Creating a Room

1. Click **"Create Room"** on the lobby screen
2. Share the 6-character room code with your friends
3. Wait for players to join
4. Click **"Start Game"** when ready

### Joining a Room

1. Get the room code from the host
2. Enter the code in the input field
3. Click **"Join Room"**
4. Wait for the host to start the game

### Gameplay

- Players take turns flipping two cards
- If the cards match, the player scores a point and continues their turn
- If the cards don't match, the turn passes to the next player
- The game ends when all pairs are matched
- The player with the most matches wins!

## Game Rules 📋

- Each player can flip 2 cards per turn
- Matching pairs earn 1 point
- Non-matching pairs end your turn
- You can only flip cards during your turn
- The game tracks all players' scores in real-time

## Technical Stack 💻

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Supabase (PostgreSQL + Realtime)
- **Styling**: Custom CSS with modern design tokens
- **Fonts**: Google Fonts (Inter)
- **Icons**: Custom SVG icons

## Browser Support 🌐

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting 🔧

### "Failed to create room" error
- Check that your Supabase credentials in `config.js` are correct
- Verify the `game_rooms` table exists in your database
- Ensure Row Level Security policies are set up correctly

### Room not updating in real-time
- Make sure Realtime is enabled for the `game_rooms` table
- Check your browser console for any errors
- Verify your Supabase project is active

### Players can't join room
- Ensure the room code is entered correctly (6 characters)
- Check that the room hasn't already started playing
- Verify network connectivity

## Credits 👏

Created with ❤️ using Supabase Realtime

## License 📄

MIT License - feel free to use this project for learning or building your own games!
