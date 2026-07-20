# Centralee WordPress Lead Capture

1. In Centralee, call `POST /v1/integrations/wordpress` while signed in. Save the returned endpoint, workspace ID, and connection key; the key is shown once.
2. Install `centralee-lead-capture.php` as a WordPress plugin and paste those values into **Settings → Centralee Leads**.
3. Install and configure Contact Form 7. Each successful form submission appears in Centralee as a new lead.

Creating the connection again rotates the old key.
