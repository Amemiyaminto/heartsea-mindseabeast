import {RECORD_PRUNE_SQL} from './record-sql.mjs';
import {FRIEND_INVITE_GET,FRIEND_INVITE_INSERT,FRIEND_GUESS_INSERT} from './friend-sql.mjs';
// Fixed server-owned operations. Never accept SQL text from an HTTP caller.
export const OPERATIONS=[
  {name:'friend_invite_get',sql:FRIEND_INVITE_GET,integers:[]},
  {name:'friend_invite_insert',sql:FRIEND_INVITE_INSERT,integers:[]},
  {name:'friend_guess_insert',sql:FRIEND_GUESS_INSERT,integers:[]},
  {name:'state_records_prune',sql:RECORD_PRUNE_SQL,integers:[]},
  {name:'record_deletions',sql:'SELECT client_id FROM record_deletions WHERE user_id=?',integers:[]},
  {name:'record_deleted',sql:'SELECT client_id FROM record_deletions WHERE user_id=? AND client_id=?',integers:[]},
  {name:'record_delete_mark',sql:'INSERT INTO record_deletions(user_id,client_id,deleted_at) VALUES(?,?,?) ON CONFLICT(user_id,client_id) DO NOTHING',integers:[]},
  {name:'records_delete_mark_all',sql:'INSERT INTO record_deletions(user_id,client_id,deleted_at) SELECT user_id,client_id,? FROM attempts WHERE user_id=? ON CONFLICT(user_id,client_id) DO NOTHING',integers:[]},
  {name:'attempt_client',sql:'SELECT client_id FROM attempts WHERE id=? AND user_id=?',integers:[]},
  {
    "name": "health",
    "sql": "SELECT id FROM users LIMIT 1",
    "integers": []
  },
  {
    "name": "profile",
    "sql": "SELECT cloud,statistics FROM users WHERE id=?",
    "integers": []
  },
  {
    "name": "catalog",
    "sql": "SELECT v.*,t.definition_json AS template_json FROM test_versions v JOIN result_templates t ON t.version_id=v.id WHERE v.id=?",
    "integers": []
  },
  {
    "name": "version_insert",
    "sql": "INSERT INTO test_versions(id,test_id,questionnaire_version,definition_json,published_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
    "integers": []
  },
  {
    "name": "template_insert",
    "sql": "INSERT INTO result_templates(version_id,definition_json) VALUES(?,?) ON CONFLICT(version_id) DO NOTHING",
    "integers": []
  },
  {
    "name": "stats_cache",
    "sql": "SELECT data_json FROM statistics_cache WHERE key=?",
    "integers": []
  },
  {
    "name": "stats_rows",
    "sql": "SELECT snapshot_json,version_id FROM (\n SELECT a.snapshot_json,a.version_id,ROW_NUMBER() OVER(PARTITION BY a.user_id,a.version_id ORDER BY a.received_at DESC,a.id DESC) AS rank\n FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.source='completed' AND u.statistics=1\n ) WHERE rank=1",
    "integers": []
  },
  {
    "name": "stats_clear",
    "sql": "DELETE FROM statistics_cache",
    "integers": []
  },
  {
    "name": "stats_save",
    "sql": "INSERT INTO statistics_cache(key,created_at,data_json) VALUES(?,?,?)",
    "integers": []
  },
  {
    "name": "preferences_save",
    "sql": "INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET cloud=excluded.cloud,statistics=excluded.statistics",
    "integers": [
      2,
      3
    ]
  },
  {
    "name": "consent_insert",
    "sql": "INSERT INTO consents(id,user_id,notice_version,cloud,statistics,recorded_at) VALUES(?,?,?,?,?,?)",
    "integers": [
      3,
      4
    ]
  },
  {
    "name": "attempt_exists",
    "sql": "SELECT fingerprint,snapshot_json,source FROM attempts WHERE id=? AND user_id=?",
    "integers": []
  },
  {
    "name": "attempt_count",
    "sql": "SELECT COUNT(*) AS count FROM attempts WHERE user_id=? AND received_at>?",
    "integers": []
  },
  {
    "name": "attempt_insert",
    "sql": "INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
    "integers": []
  },
  {
    "name": "answer_insert",
    "sql": "INSERT INTO answers(attempt_id,ordinal,question_id,value) VALUES(?,?,?,?) ON CONFLICT(attempt_id,ordinal) DO NOTHING",
    "integers": [
      1,
      3
    ]
  },
  {
    "name": "attempt_stored",
    "sql": "SELECT snapshot_json,fingerprint,source FROM attempts WHERE id=? AND user_id=?",
    "integers": []
  },
  {
    "name": "attempt_list",
    "sql": "SELECT id,client_id,received_at,source,snapshot_json FROM attempts WHERE user_id=? ORDER BY received_at DESC,id DESC LIMIT 21",
    "integers": []
  },
  {
    "name": "attempt_page",
    "sql": "SELECT id,client_id,received_at,source,snapshot_json FROM attempts WHERE user_id=? AND (received_at<? OR (received_at=? AND id<?)) ORDER BY received_at DESC,id DESC LIMIT 21",
    "integers": []
  },
  {
    "name": "attempt_get",
    "sql": "SELECT snapshot_json,source FROM attempts WHERE id=? AND user_id=?",
    "integers": []
  },
  {
    "name": "answers_delete_one",
    "sql": "DELETE FROM answers WHERE attempt_id=? AND EXISTS(SELECT 1 FROM attempts WHERE id=? AND user_id=?)",
    "integers": []
  },
  {
    "name": "attempt_delete_one",
    "sql": "DELETE FROM attempts WHERE id=? AND user_id=?",
    "integers": []
  },
  {
    "name": "answers_delete_all",
    "sql": "DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=?)",
    "integers": []
  },
  {
    "name": "attempts_delete",
    "sql": "DELETE FROM attempts WHERE user_id=?",
    "integers": []
  },
  {
    "name": "consents_delete",
    "sql": "DELETE FROM consents WHERE user_id=?",
    "integers": []
  },
  {
    "name": "preferences_clear",
    "sql": "UPDATE users SET cloud=0,statistics=0 WHERE id=?",
    "integers": []
  },
  {
    "name": "state_delete_all",
    "sql": "DELETE FROM member_states WHERE user_id=?",
    "integers": []
  },
  {
    "name": "member_preferences_delete",
    "sql": "DELETE FROM member_preferences WHERE user_id=?",
    "integers": []
  },
  {
    "name": "profile_delete",
    "sql": "DELETE FROM users WHERE id=?",
    "integers": []
  },
  {
    "name": "member_preferences",
    "sql": "SELECT enabled,notice_version FROM member_preferences WHERE user_id=?",
    "integers": []
  },
  {
    "name": "statistics_preference",
    "sql": "SELECT statistics FROM users WHERE id=?",
    "integers": []
  },
  {
    "name": "member_profile_save",
    "sql": "INSERT INTO users(id,created_at,cloud,statistics) VALUES(?,?,?,0) ON CONFLICT(id) DO UPDATE SET cloud=CASE WHEN excluded.cloud=1 THEN 1 ELSE users.cloud END",
    "integers": [
      2
    ]
  },
  {
    "name": "member_preferences_save",
    "sql": "INSERT INTO member_preferences(user_id,enabled,notice_version,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET enabled=excluded.enabled,notice_version=excluded.notice_version,updated_at=excluded.updated_at",
    "integers": [
      1
    ]
  },
  {
    "name": "state_get",
    "sql": "SELECT revision,payload_json,updated_at FROM member_states WHERE user_id=?",
    "integers": []
  },
  {
    "name": "state_insert",
    "sql": "INSERT INTO member_states(user_id,revision,payload_json,updated_at) SELECT ?,1,?,? WHERE EXISTS(SELECT 1 FROM member_preferences WHERE user_id=? AND enabled=1) ON CONFLICT(user_id) DO NOTHING",
    "integers": []
  },
  {
    "name": "state_update",
    "sql": "UPDATE member_states SET revision=revision+1,payload_json=?,updated_at=? WHERE user_id=? AND revision=? AND EXISTS(SELECT 1 FROM member_preferences WHERE user_id=? AND enabled=1)",
    "integers": [
      3
    ]
  },
  {
    "name": "state_tombstone",
    "sql": "UPDATE member_states SET revision=revision+1,payload_json='null',updated_at=? WHERE user_id=? AND revision=?",
    "integers": [
      2
    ]
  },
  {
    "name": "member_preferences_pause",
    "sql": "UPDATE member_preferences SET enabled=0,updated_at=? WHERE user_id=?",
    "integers": []
  },
  {
    "name": "administrator",
    "sql": "SELECT email FROM administrators WHERE email=?",
    "integers": []
  }
];
