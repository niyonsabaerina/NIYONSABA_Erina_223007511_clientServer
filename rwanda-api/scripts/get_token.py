"""Print a Supabase access token for curl testing.
Usage:  python scripts/get_token.py email password"""
import os, sys
import requests
from dotenv import load_dotenv

load_dotenv()
url, key = os.environ["SUPABASE_URL"], os.environ["SUPABASE_ANON_KEY"]
r = requests.post(f"{url}/auth/v1/token?grant_type=password",
                  headers={"apikey": key}, json={"email": sys.argv[1], "password": sys.argv[2]}, timeout=10)
print(r.json().get("access_token") or r.text)
