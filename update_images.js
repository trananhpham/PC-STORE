const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/pc_store.db');

const updates = [
  { id: 1, url: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800&q=80' },
  { id: 2, url: 'https://images.unsplash.com/photo-1593642702821-c823b040e8a5?w=800&q=80' },
  { id: 3, url: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800&q=80' },
  { id: 4, url: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&q=80' },
  { id: 5, url: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800&q=80' },
  { id: 6, url: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800&q=80' },
  { id: 7, url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=80' },
  { id: 8, url: 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=800&q=80' }
];

db.serialize(() => {
  const stmt = db.prepare('UPDATE Computers SET image_url = ? WHERE id = ?');
  for (const update of updates) {
    stmt.run(update.url, update.id);
  }
  stmt.finalize();
});

db.close(() => {
  console.log('Images updated successfully!');
});
