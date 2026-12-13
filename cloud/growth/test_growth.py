import sqlite3, pathlib, unittest
ROOT=pathlib.Path(__file__).resolve().parent
class GrowthTests(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:')
  self.db.execute('PRAGMA foreign_keys=ON')
  self.db.executescript((ROOT/'schema.sql').read_text())
 def test_disabled_default(self):
  self.assertEqual(self.db.execute('SELECT enabled FROM growth_settings').fetchone(),(0,))
 def test_unique_attribution_and_self_referral(self):
  self.db.execute("INSERT INTO growth_codes(code,owner_id,kind) VALUES('LU-TEST','owner','referral')")
  self.db.execute("INSERT INTO growth_attributions(referred_user_id,code,owner_id,kind) VALUES('friend','LU-TEST','owner','referral')")
  for user in ('friend','owner'):
   with self.assertRaises(sqlite3.IntegrityError):
    self.db.execute("INSERT INTO growth_attributions(referred_user_id,code,owner_id,kind) VALUES(?,'LU-TEST','owner','referral')",(user,))
 def test_workout_deduplication(self):
  self.db.execute("INSERT INTO growth_workout_events(user_id,workout_id) VALUES('friend','w1')")
  self.db.execute("INSERT OR IGNORE INTO growth_workout_events(user_id,workout_id) VALUES('friend','w1')")
  self.assertEqual(self.db.execute('SELECT COUNT(*) FROM growth_workout_events').fetchone(),(1,))
 def test_milestone_idempotency(self):
  for _ in range(2):
   self.db.execute("INSERT OR IGNORE INTO growth_milestone_rewards(owner_id,milestone,days) VALUES('owner',3,90)")
  self.assertEqual(self.db.execute('SELECT status FROM growth_milestone_rewards').fetchall(),[('pending',)])
 def test_invalid_milestone(self):
  with self.assertRaises(sqlite3.IntegrityError):
   self.db.execute("INSERT INTO growth_milestone_rewards(owner_id,milestone,days) VALUES('owner',25,30)")
 def test_real_redemption_sql(self):
  import re
  source=(ROOT.parent/'src'/'growth-program.js').read_text()
  sql=re.search(r'export async function claimCode[\s\S]*?db.prepare\(`([\s\S]*?)`\)',source).group(1)
  self.db.execute("CREATE TABLE users(id TEXT PRIMARY KEY,created_at TEXT)")
  self.db.execute("INSERT INTO users VALUES('new',CURRENT_TIMESTAMP),('owner',CURRENT_TIMESTAMP),('old',datetime('now','-2 days'))")
  self.db.execute("INSERT INTO growth_codes(code,owner_id,kind,active) VALUES('LU-TEST','owner','referral',1)")
  def claim(user): return self.db.execute(sql,(user,'LU-TEST',user,user)).rowcount
  self.assertEqual(claim('new'),0)
  self.db.execute("UPDATE growth_settings SET enabled=1")
  self.assertEqual(claim('old'),0)
  self.assertEqual(claim('owner'),0)
  self.assertEqual(claim('missing'),0)
  self.assertEqual(claim('new'),1)
  self.assertEqual(claim('new'),0)
 def test_real_qualification_sql(self):
  import re
  source=(ROOT.parent/'src'/'growth-program.js').read_text()
  sql=re.search(r'export async function queueReferralRewards[\s\S]*?db.prepare\(`([\s\S]*?)`\)',source).group(1)
  self.db.execute("UPDATE growth_settings SET enabled=1")
  self.db.execute("INSERT INTO growth_codes(code,owner_id,kind,active) VALUES('LU-TEST','owner','referral',1)")
  self.db.execute("INSERT INTO growth_attributions(referred_user_id,code,owner_id,kind) VALUES('friend','LU-TEST','owner','referral')")
  for i in range(3):
   self.db.execute("INSERT INTO growth_workout_events(user_id,workout_id) VALUES('friend',?)",(str(i),))
   self.assertEqual(self.db.execute(sql,('friend',)).rowcount,int(i==2))
  self.assertEqual(self.db.execute(sql,('friend',)).rowcount,0)
if __name__=='__main__': unittest.main()
