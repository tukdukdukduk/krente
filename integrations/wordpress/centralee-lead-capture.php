<?php
/**
 * Plugin Name: Centralee Lead Capture
 * Description: Sends Contact Form 7 submissions to Centralee as leads.
 * Version: 0.1.0
 */

if (!defined('ABSPATH')) exit;

add_action('admin_menu', function () {
  add_options_page('Centralee Lead Capture', 'Centralee Leads', 'manage_options', 'centralee-leads', 'centralee_leads_settings');
});

add_action('admin_init', function () {
  register_setting('centralee_leads', 'centralee_leads_endpoint', ['sanitize_callback' => 'esc_url_raw']);
  register_setting('centralee_leads', 'centralee_leads_workspace', ['sanitize_callback' => 'sanitize_text_field']);
  register_setting('centralee_leads', 'centralee_leads_key', ['sanitize_callback' => 'sanitize_text_field']);
});

function centralee_leads_settings() { ?>
  <div class="wrap"><h1>Centralee Lead Capture</h1><p>Paste the connection details generated in Centralee. Contact Form 7 submissions will become new leads.</p>
  <form method="post" action="options.php"><?php settings_fields('centralee_leads'); ?>
    <table class="form-table">
      <tr><th><label for="centralee_leads_endpoint">Endpoint</label></th><td><input class="regular-text" type="url" id="centralee_leads_endpoint" name="centralee_leads_endpoint" value="<?php echo esc_attr(get_option('centralee_leads_endpoint')); ?>" required></td></tr>
      <tr><th><label for="centralee_leads_workspace">Workspace</label></th><td><input class="regular-text" id="centralee_leads_workspace" name="centralee_leads_workspace" value="<?php echo esc_attr(get_option('centralee_leads_workspace')); ?>" required></td></tr>
      <tr><th><label for="centralee_leads_key">Connection key</label></th><td><input class="regular-text" type="password" id="centralee_leads_key" name="centralee_leads_key" value="<?php echo esc_attr(get_option('centralee_leads_key')); ?>" required></td></tr>
    </table><?php submit_button(); ?>
  </form></div><?php
}

function centralee_leads_value($fields, $names) {
  foreach ($names as $name) if (!empty($fields[$name])) return is_array($fields[$name]) ? implode(', ', $fields[$name]) : $fields[$name];
  return '';
}

add_action('wpcf7_before_send_mail', function ($form) {
  $endpoint = get_option('centralee_leads_endpoint');
  $workspace = get_option('centralee_leads_workspace');
  $key = get_option('centralee_leads_key');
  if (!$endpoint || !$workspace || !$key) return;

  $submission = WPCF7_Submission::get_instance();
  $fields = $submission ? $submission->get_posted_data() : [];
  $name = centralee_leads_value($fields, ['your-name', 'name', 'full-name']);
  $email = centralee_leads_value($fields, ['your-email', 'email', 'email-address']);
  $phone = centralee_leads_value($fields, ['your-phone', 'phone', 'tel']);
  $company = centralee_leads_value($fields, ['company', 'company-name', 'business-name']);
  $details = array_filter($fields, function ($value, $field) {
    return strpos($field, '_wpcf7') !== 0 && !in_array($field, ['_wpnonce', '_wpcf7_unit_tag'], true);
  }, ARRAY_FILTER_USE_BOTH);
  $payload = array_filter([
    'title' => $company ?: ($name ?: ($email ?: $form->title())),
    'contactName' => $name ?: null,
    'email' => $email ?: null,
    'phone' => $phone ?: null,
    'sourceName' => 'WordPress: ' . $form->title(),
    'sourceCostType' => 'free',
    'notes' => wp_json_encode($details, JSON_UNESCAPED_UNICODE),
  ], function ($value) { return $value !== null; });
  wp_remote_post($endpoint, ['timeout' => 8, 'headers' => ['Content-Type' => 'application/json', 'X-Centralee-Workspace' => $workspace, 'X-Centralee-Key' => $key], 'body' => wp_json_encode($payload)]);
}, 10, 1);
