<?php

namespace GutenSuiteMap\Api;

/**
 * REST bootstrap. Controllers self-register their routes.
 */
class Api
{
    public function __construct()
    {
        new MapsController();
        new MarkersController();
        new TermsController();
    }
}
