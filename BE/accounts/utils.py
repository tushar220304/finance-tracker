import jwt
import datetime
from django.conf import settings


def generate_tokens(user):
    now = datetime.datetime.now(datetime.timezone.utc)

    access_payload = {
        'user_id': user.id,
        'exp': now + datetime.timedelta(hours=1),
        'iat': now,
        'type': 'access',
    }
    refresh_payload = {
        'user_id': user.id,
        'exp': now + datetime.timedelta(days=7),
        'iat': now,
        'type': 'refresh',
    }

    access_token = jwt.encode(access_payload, settings.SECRET_KEY, algorithm='HS256')
    refresh_token = jwt.encode(refresh_payload, settings.SECRET_KEY, algorithm='HS256')

    return access_token, refresh_token
