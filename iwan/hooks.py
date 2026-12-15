app_name = "iwan"
app_title = "Iwan"
app_publisher = "Mhossam-a"
app_description = "Iwan: a calm Arabic-first Desk theme for ERPNext v16"
app_email = "mohammedhossam168@gmail.com"
app_license = "mit"
required_apps = ["frappe"]

# Iwan only changes how Desk looks. It has no doctypes, no document events,
# no scheduler jobs and no fixtures, so it never reads or writes ERPNext data.
# The two files below load in Desk only (not in print, portal or Web Forms).
app_include_css = ["/assets/iwan/css/iwan.css"]
app_include_js = ["/assets/iwan/js/iwan.js"]
