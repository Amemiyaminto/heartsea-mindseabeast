export const FRIEND_INVITE_GET='SELECT f.token,f.user_id,f.expires_at,a.client_id,a.snapshot_json FROM friend_invites f JOIN attempts a ON a.id=f.attempt_id WHERE f.token=?';
export const FRIEND_INVITE_INSERT='INSERT INTO friend_invites(token,user_id,attempt_id,created_at,expires_at) VALUES(?,?,?,?,?) ON CONFLICT(attempt_id) DO NOTHING';
export const FRIEND_GUESS_INSERT='INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM friend_invites WHERE token=? AND expires_at>?) ON CONFLICT(id) DO NOTHING';
