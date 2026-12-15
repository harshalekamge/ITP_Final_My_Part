#!/bin/bash
# End-to-end API checks against the running merged backend.
B=http://localhost:4000
U=/tmp/cj_user; A=/tmp/cj_admin; U2=/tmp/cj_user2
rm -f $U $A $U2
pass=0; fail=0
check() { # name, expected substring, actual
  if echo "$3" | grep -q -- "$2"; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 -> $(echo "$3" | head -c 300)"; fi
}
j() { curl -s -H 'Content-Type: application/json' "$@"; }
code() { curl -s -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' "$@"; }
otp_for() { grep -A3 "To: $1" /tmp/backend.log | grep -oE '\b[0-9]{6}\b' | tail -1; }
EM="tester$RANDOM@example.com"; EM2="other$RANDOM@example.com"

# --- Auth (GreenCycle) ---
check register '"success":true' "$(j -c $U -X POST $B/api/auth/register -d "{\"name\":\"Test User\",\"email\":\"$EM\",\"password\":\"Passw0rd!\"}")"
sleep 1; OTP=$(otp_for $EM)
check otp-email-logged '[0-9]' "$OTP"
check verify-email '"success":true' "$(j -b $U -c $U -X POST $B/api/auth/verify-account -d "{\"otp\":\"$OTP\"}")"
check is-auth '"success":true' "$(j -b $U $B/api/auth/is-auth)"
check logout '"success":true' "$(j -b $U -c $U -X POST $B/api/auth/logout)"
check login-wrong-pass '"success":false' "$(j -X POST $B/api/auth/login -d "{\"email\":\"$EM\",\"password\":\"nope\"}")"
check login '"success":true' "$(j -c $U -X POST $B/api/auth/login -d "{\"email\":\"$EM\",\"password\":\"Passw0rd!\"}")"
check user-data '"role":"user"' "$(j -b $U $B/api/user/data)"
check forgot-password '"success":true' "$(j -X POST $B/api/auth/send-reset-otp -d "{\"email\":\"$EM\"}")"
sleep 1; ROTP=$(otp_for $EM)
check reset-password '"success":true' "$(j -X POST $B/api/auth/reset-password -d "{\"email\":\"$EM\",\"otp\":\"$ROTP\",\"newPassword\":\"Passw0rd2!\"}")"
check login-new-pass '"success":true' "$(j -c $U -X POST $B/api/auth/login -d "{\"email\":\"$EM\",\"password\":\"Passw0rd2!\"}")"
check profile-update '"success":true' "$(j -b $U -X PUT $B/api/user/profile -d '{"name":"Test User Renamed"}')"
check monthly-limit '"success":true' "$(j -b $U -X PUT $B/api/user/set-monthly-limit -d '{"monthlyPlasticLimit":50}')"
check plastic-data '"success":true' "$(j -b $U $B/api/user/plastic-data)"

# --- Dashboard (GreenCycle) ---
R=$(j -b $U -X POST $B/api/dashboard/eco-actions -d '{"text":"Used a reusable bag","category":"Reduce"}')
check eco-action-add '"text":"Used a reusable bag"' "$R"
AID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check eco-action-complete '"completed":true' "$(j -b $U -X PUT $B/api/dashboard/eco-actions/$AID -d '{"completed":true}')"
check daily-actions '"suggested":true' "$(j -b $U $B/api/dashboard/daily-actions)"
check eco-actions-history '"Used a reusable bag"' "$(j -b $U $B/api/dashboard/eco-actions)"
check achievements '"isEarned":true' "$(j -b $U $B/api/dashboard/achievements)"
check achievement-defs '"tier"' "$(j -b $U $B/api/dashboard/achievement-definitions)"
check stats '"success":true' "$(j -b $U $B/api/dashboard/stats)"
check weekly-chart '"count":1' "$(j -b $U $B/api/dashboard/analytics/weekly-completed-actions)"
check category-breakdown '"Reduce"' "$(j -b $U $B/api/dashboard/analytics/category-breakdown)"
check leaderboard '"totalCompletedActions":1' "$(j -b $U $B/api/dashboard/leaderboard)"
check weekly-report '"success":true' "$(j -b $U -X POST $B/api/dashboard/generate-weekly-report)"
check range-report '"success":true' "$(j -b $U -X POST $B/api/dashboard/analytics/report-range -d '{"startDate":"2026-12-01","endDate":"2026-12-31"}')"
R=$(j -b $U -X POST $B/api/dashboard/eco-actions -d '{"text":"temp","category":"Reuse"}'); TID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check eco-action-delete '"success":true' "$(j -b $U -X DELETE $B/api/dashboard/eco-actions/$TID)"

# --- Footprint calculator (merged GreenCycle + ITP) ---
check calc-guest '"success":true' "$(j -X POST $B/api/footprint/calculate -d '{"bottles":5,"bags":10,"straws":3,"containers":2,"wrappers":4}')"
R=$(j -b $U -X POST $B/api/footprint/save-usage -d '{"bottles":5,"bags":10,"straws":3,"containers":2,"wrappers":4,"carbonFootprint":1.5,"points":40}')
check calc-save '"success":true' "$R"
check calc-history '"success":true' "$(j -b $U $B/api/footprint/history)"
FID=$(j -b $U $B/api/footprint/history | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check calc-report 'PDF' "$(j -b $U $B/api/footprint/report | head -c 8)"
check calc-delete '"success":true' "$(j -b $U -X DELETE $B/api/footprint/history/$FID)"
check calc-save-needs-login 401 "$(code -X POST $B/api/footprint/save-usage -d '{}')"

# --- Admin login (ITP roles) ---
check admin-login '"role":"admin"' "$(j -c $A -X POST $B/api/auth/login -d "{\"email\":\"${ADMIN_EMAIL:-admin@test.local}\",\"password\":\"${ADMIN_PASSWORD:-AdminPass123}\"}")"

# --- Knowledge Hub cards (ITP) ---
check cards-list '"Cards"' "$(j $B/api/cards)"
check card-create-user-403 403 "$(code -b $U -X POST $B/api/cards -d '{"title":"x","imageLink":"x","shortDescription":"x","longDescription":"x","category":"x"}')"
R=$(j -b $A -X POST $B/api/cards -d '{"title":"Test card","imageLink":"https://example.com/a.png","shortDescription":"short","longDescription":"long","category":"Tips"}')
check card-create-admin '"card"' "$R"; CID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check card-get '"Test card"' "$(j $B/api/cards/$CID)"
check card-update '"Edited card"' "$(j -b $A -X PUT $B/api/cards/$CID -d '{"title":"Edited card"}')"
check card-delete 200 "$(code -b $A -X DELETE $B/api/cards/$CID)"

# --- Products (ITP) ---
check products-list '"products"' "$(j $B/api/products)"
R=$(j -b $A -X POST $B/api/products -d '{"name":"Test product","price":250,"description":"Reusable bottle","imageUrl":"https://example.com/p.png"}')
check product-create '"product"' "$R"; PID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check product-update '"Edited product"' "$(j -b $A -X PUT $B/api/products/$PID -d '{"name":"Edited product"}')"
check product-user-403 403 "$(code -b $U -X DELETE $B/api/products/$PID)"
check product-delete 200 "$(code -b $A -X DELETE $B/api/products/$PID)"

# --- Recycle centres (ITP + recycling directory) ---
check centres-list '"centers"' "$(j $B/api/recycle-centers)"
check centres-district 'Kandy' "$(j "$B/api/recycle-centers?district=Kandy")"
check centres-search '"centers"' "$(j "$B/api/recycle-centers?q=sample")"
check centres-material '"centers"' "$(j "$B/api/recycle-centers?material=PET")"
check centres-districts 'Colombo' "$(j $B/api/recycle-centers/districts)"
R=$(j -b $A -X POST $B/api/recycle-centers -d '{"name":"Test Centre","address":"1 Main St","district":"Matara","phone":"0110000000","lat":5.95,"lng":80.54,"materialsAccepted":"PET, HDPE"}')
check centre-create '"center"' "$R"; RID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check centre-materials-array '"HDPE"' "$R"
check centre-update '"Edited Centre"' "$(j -b $A -X PUT $B/api/recycle-centers/$RID -d '{"name":"Edited Centre"}')"
check centre-user-403 403 "$(code -b $U -X DELETE $B/api/recycle-centers/$RID)"
check centre-delete 200 "$(code -b $A -X DELETE $B/api/recycle-centers/$RID)"

# --- Upcycling (recycling directory) ---
check upcycling-list '"success":true' "$(j $B/api/upcycling)"
check upcycling-guest-401 401 "$(code -X POST $B/api/upcycling -d '{"projectTitle":"x"}')"
R=$(j -b $U -X POST $B/api/upcycling -d '{"projectTitle":"Bottle planter","description":"Cut a bottle","materialsUsed":"Bottle","instructions":"Cut, fill, plant"}')
check upcycling-create '"success":true' "$R"; UPID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
j -c $U2 -X POST $B/api/auth/register -d "{\"name\":\"Other\",\"email\":\"$EM2\",\"password\":\"Passw0rd!\"}" >/dev/null
sleep 1; check verify-second-user '"success":true' "$(j -b $U2 -c $U2 -X POST $B/api/auth/verify-account -d "{\"otp\":\"$(otp_for $EM2)\"}")"
check upcycling-not-owner-403 403 "$(code -b $U2 -X PUT $B/api/upcycling/$UPID -d '{"projectTitle":"hijack"}')"
check upcycling-canEdit 'canEdit":true' "$(j -b $U $B/api/upcycling)"
check upcycling-update '"success":true' "$(j -b $U -X PUT $B/api/upcycling/$UPID -d '{"projectTitle":"Bottle planter v2"}')"
check upcycling-delete '"success":true' "$(j -b $U -X DELETE $B/api/upcycling/$UPID)"

# --- Forum (malith branch, now with real accounts) ---
R=$(j -b $U -X POST $B/api/forum/posts -d '{"content":"<p>Hello <b>forum</b><script>x</script></p>"}')
check post-create '"success":true' "$R"; POID=$(echo "$R" | grep -oE '"_id":"[a-f0-9]{24}"' | head -1 | cut -d'"' -f4)
check posts-list '"success":true' "$(j $B/api/forum/posts)"
check post-favorite '"success":true' "$(j -b $U2 -X POST $B/api/forum/posts/$POID/favorite)"
R=$(j -b $U2 -X POST $B/api/forum/posts/$POID/comments -d '{"content":"Nice post"}'); check post-comment '"success":true' "$R"
check post-flag '"success":true' "$(j -b $U2 -X POST $B/api/forum/posts/$POID/flag)"
check post-edit-not-owner 403 "$(code -b $U2 -X PUT $B/api/forum/posts/$POID -d '{"content":"x"}')"
check post-edit '"success":true' "$(j -b $U -X PUT $B/api/forum/posts/$POID -d '{"content":"<p>Edited</p>"}')"
R=$(j -b $U -X POST $B/api/forum/questions -d '{"title":"How to recycle PET?","content":"Where can I take bottles?"}')
check question-create '"success":true' "$R"; QID=$(echo "$R" | grep -oE '"questionId":"[a-f0-9]{24}"' | cut -d'"' -f4)
check question-answer '"success":true' "$(j -b $U2 -X POST $B/api/forum/questions/$QID/answers -d '{"content":"Any recycle centre"}')"
check question-upvote '"success":true' "$(j -b $U2 -X POST $B/api/forum/questions/$QID/vote -d '{"voteType":1}')"
check question-switch-vote '"success":true' "$(j -b $U2 -X POST $B/api/forum/questions/$QID/vote -d '{"voteType":-1}')"
check question-pin-user-403 403 "$(code -b $U -X POST $B/api/forum/questions/$QID/pin)"
check question-pin-admin '"success":true' "$(j -b $A -X POST $B/api/forum/questions/$QID/pin)"
check questions-top '"success":true' "$(j "$B/api/forum/questions?sort=top")"
check question-get '"How to recycle PET?"' "$(j $B/api/forum/questions/$QID)"

# --- Uploads ---
printf '\x89PNG\r\n\x1a\n' > /tmp/t.png
check upload '"url":"/uploads/' "$(curl -s -b $U -F "file=@/tmp/t.png;type=image/png" $B/api/uploads)"
check upload-guest-401 401 "$(curl -s -o /dev/null -w '%{http_code}' -F "file=@/tmp/t.png;type=image/png" $B/api/uploads)"

# --- Contact + newsletter ---
check contact '"success":true' "$(j -X POST $B/api/contact -d '{"name":"A","email":"a@example.com","subject":"Hi","message":"Hello"}')"
check contact-bad-email '"success":false' "$(j -X POST $B/api/contact -d '{"name":"A","email":"bad","subject":"Hi","message":"Hello"}')"
check newsletter '"success":true' "$(j -X POST $B/api/newsletter -d '{"email":"news@example.com"}')"

# --- Admin panel ---
check admin-stats-user-403 403 "$(code -b $U $B/api/admin/stats)"
check admin-stats '"flaggedPosts":1' "$(j -b $A $B/api/admin/stats)"
check admin-users "$EM" "$(j -b $A $B/api/admin/users)"
U2ID=$(j -b $A $B/api/admin/users | grep -oE "\"_id\":\"[a-f0-9]{24}\",\"name\":\"Other\"" | cut -d'"' -f4)
check admin-messages '"subject":"Hi"' "$(j -b $A $B/api/admin/messages)"
check admin-subscribers 'news@example.com' "$(j -b $A $B/api/admin/subscribers)"
check admin-flagged '"flags":1' "$(j -b $A $B/api/admin/flagged-posts)"
check admin-clear-flags '"success":true' "$(j -b $A -X PUT $B/api/admin/flagged-posts/$POID/clear)"
check admin-disable-user '"status":"disabled"' "$(j -b $A -X PUT $B/api/admin/users/$U2ID -d '{"status":"disabled"}')"
check disabled-user-blocked 403 "$(code -X POST $B/api/auth/login -d "{\"email\":\"$EM2\",\"password\":\"Passw0rd!\"}")"
check admin-promote '"role":"admin"' "$(j -b $A -X PUT $B/api/admin/users/$U2ID -d '{"role":"admin","status":"active"}')"
check admin-delete-post '"success":true' "$(j -b $A -X DELETE $B/api/forum/posts/$POID)"

echo "TOTAL pass=$pass fail=$fail"
