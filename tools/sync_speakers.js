#!/usr/bin/env node
/**
 * SAIRH 2027 - Standalone Node.js Database Speakers Synchronizer
 * Connects directly to SQL Server database 'SAIRH', queries [dbo].[vw_SummitSpeakers],
 * and writes the active speakers to Content/data/speakers.json.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.dirname(__dirname);
const BASE_DIR = path.join(ROOT_DIR, 'AIE', 'AIE');
const SPEAKERS_JSON = path.join(BASE_DIR, 'Content', 'data', 'speakers.json');

async function syncSpeakers() {
  console.log('==================================================================');
  console.log('   SAIRH 2027 - Database Speakers Synchronizer (Node.js)         ');
  console.log('==================================================================');

  let sql;
  try {
    sql = require(path.join(BASE_DIR, 'node_modules', 'mssql'));
  } catch (e) {
    try {
      sql = require('mssql');
    } catch (e2) {
      console.error('[ERROR] Could not load mssql module:', e2.message);
      process.exit(1);
    }
  }

  // The database password is no longer in the code or in Web.config:
  // it comes from environment variables or the ASP.NET User Secrets file (see AIE/AIE/dbSecrets.js and SECRETS.md).
  const { getDbConfig } = require(path.join(BASE_DIR, 'dbSecrets.js'));
  const found = getDbConfig(5000);
  if (!found) {
    console.error('[ERROR] No database password configured. See SECRETS.md (User Secrets or DB_PASSWORD).');
    process.exit(1);
  }
  const { source, ...dbConfig } = found;
  console.log(`[Config] Using the database settings from ${source}.`);
  const configs = [dbConfig];

  let pool = null;
  for (const cfg of configs) {
    try {
      console.log(`[Connecting] SQL Server at ${cfg.server}:${cfg.port}/${cfg.database}...`);
      pool = await new sql.ConnectionPool(cfg).connect();
      console.log(`[+] Connected successfully to ${cfg.database}!`);
      break;
    } catch (e) {
      // try next
    }
  }

  if (!pool) {
    console.error('[-] Could not connect to SQL Server on any tested configuration.');
    process.exit(1);
  }

  try {
    const q = `
      IF OBJECT_ID(N'[dbo].[vw_SummitSpeakers]', N'V') IS NOT NULL
      BEGIN
          SELECT * FROM [dbo].[vw_SummitSpeakers] ORDER BY [Sorting] ASC, [SpeakerID] ASC;
      END
      ELSE IF OBJECT_ID(N'[dbo].[Sessions]', N'U') IS NOT NULL
      BEGIN
          SELECT s.*, 
                 sess.[SessionID],
                 sess.[TitleEn] AS [LectureTitleEn],
                 sess.[TitleAr] AS [LectureTitleAr],
                 sess.[Track] AS [Track],
                 sess.[TrackNameEn] AS [TrackNameEn],
                 sess.[TrackNameAr] AS [TrackNameAr],
                 sess.[RoomEn], sess.[RoomAr],
                 sess.[DayNumber], sess.[StartTime], sess.[EndTime],
                 sess.[RoleEn] AS [SessionRoleEn], sess.[RoleAr] AS [SessionRoleAr]
          FROM [dbo].[Speakers] s
          LEFT JOIN [dbo].[Sessions] sess ON s.[SpeakerID] = sess.[SpeakerID]
          WHERE s.[IsActive] = 1
          ORDER BY s.[Sorting] ASC, s.[SpeakerID] ASC;
      END
      ELSE
      BEGIN
          SELECT * FROM [dbo].[Speakers] WHERE [IsActive] = 1 ORDER BY [Sorting] ASC, [SpeakerID] ASC;
      END
    `;

    const res = await pool.request().query(q);
    const speakers = res.recordset || [];
    console.log(`[+] Retrieved ${speakers.length} active speakers from database.`);

    fs.writeFileSync(SPEAKERS_JSON, JSON.stringify(speakers, null, 2), 'utf8');
    console.log(`[+] Successfully wrote updated speakers to ${SPEAKERS_JSON}!`);

    const trackA = speakers.filter(s => (s.Track || '').toLowerCase() === 'track-a').length;
    const trackB = speakers.filter(s => (s.Track || '').toLowerCase() === 'track-b').length;
    const trackC = speakers.filter(s => (s.Track || '').toLowerCase() === 'track-c').length;
    console.log(`    * Track A: ${trackA}`);
    console.log(`    * Track B: ${trackB}`);
    console.log(`    * Track C: ${trackC}`);
    console.log(`    * Total:   ${speakers.length}`);

    await pool.close();
    process.exit(0);
  } catch (err) {
    console.error('[-] Query execution error:', err.message);
    if (pool) await pool.close();
    process.exit(1);
  }
}

syncSpeakers();
