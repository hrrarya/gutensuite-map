<?php

namespace GutenSuiteMap;

/**
 * Frontend bootstrapper. Loads the shortcode handler and the
 * conditional asset manager on non-admin requests.
 */
class Frontend
{
    public function __construct()
    {
        new Frontend\Shortcode();
        new Frontend\AssetManager();
    }
}
