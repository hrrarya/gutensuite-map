<?php

namespace GutenSuiteMap\Admin;

class Menu {
    /**
	 * add plugin menu page and submenu pages
	 */
	public function __construct()
	{
		add_action('admin_menu', [$this, 'admin_menu']);
	}

	/**
	 * add admin menu page
	 * @return hooks
	 */
	public function admin_menu()
	{
		add_submenu_page( 
			'options-general.php', 'Gutensuite Map', 'Gutensuite Map', 'manage_options', 'gutensuite-map', array(&$this, 'load_main_template')
		);
	}
	public function load_main_template()
	{
		echo '<div id="gutensuite-map-body" class="gutensuite-map-body"></div>';
	}
}