import httpx

URL = 'https://bopxlphvyjknmbgbwhjj.supabase.co'
KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJvcHhscGh2eWprbm1iZ2J3aGpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY2ODE3NTYsImV4cCI6MjEwMjI1Nzc1Nn0.Kw6Xcokc9vJEk-jWo5PKqFw6Pk4If2DP35lOaifwyPU'
H = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY}

checks = [
    ('problem_examples table',       URL + '/rest/v1/problem_examples?limit=0'),
    ('problem_test_cases table',     URL + '/rest/v1/problem_test_cases?limit=0'),
    ('problems.constraints',         URL + '/rest/v1/problems?select=constraints&limit=0'),
    ('problems.rules',               URL + '/rest/v1/problems?select=rules&limit=0'),
    ('problems.input_format',        URL + '/rest/v1/problems?select=input_format&limit=0'),
    ('problems.output_format',       URL + '/rest/v1/problems?select=output_format&limit=0'),
    ('problems.maximum_score',       URL + '/rest/v1/problems?select=maximum_score&limit=0'),
    ('problems.time_limit',          URL + '/rest/v1/problems?select=time_limit&limit=0'),
    ('problems.memory_limit',        URL + '/rest/v1/problems?select=memory_limit&limit=0'),
]

all_ok = True
for name, endpoint in checks:
    r = httpx.get(endpoint, headers=H)
    ok = r.status_code == 200
    if not ok:
        all_ok = False
        msg = ''
        try:
            msg = r.json().get('message', '')
        except Exception:
            msg = r.text[:80]
        print('FAIL ' + name + ': ' + str(r.status_code) + ' ' + msg)
    else:
        print('OK   ' + name)

print()
if all_ok:
    print('SUCCESS: All columns and tables are present.')
else:
    print('PARTIAL: Some items are still missing.')
