app_name = "iwan"
app_title = "Iwan"
app_publisher = "Mhossam-a"
app_description = "Iwan: a calm Arabic-first Desk theme for ERPNext v16"
app_email = "mohammedhossam168@gmail.com"
app_license = "mit"
required_apps = ["frappe"]

# Iwan's own page on the apps screen, next to ERPNext.
add_to_apps_screen = [
	{
		"name": app_name,
		"logo": "/assets/iwan/images/iwan-logo.svg",
		"title": app_title,
		"route": "/desk/iwan",
	}
]

# Iwan has one page (/desk/iwan) and changes how Desk looks. It has no doctypes, no document events,
# no scheduler jobs and no fixtures, so it never writes ERPNext data. The page only counts documents
# the user can already see (frappe.db.count), the same as a list view does.
# The two files below load in Desk only (not in print, portal or Web Forms).
app_include_css = ["/assets/iwan/css/iwan.css", "/assets/iwan/css/riyal.css"]
# The riyal sign font also serves print previews and web pages.
web_include_css = ["/assets/iwan/css/riyal.css"]
app_include_js = ["/assets/iwan/js/iwan.js"]
