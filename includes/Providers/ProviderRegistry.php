<?php

namespace GutenSuiteMap\Providers;

/**
 * Central registry of available map providers. Future drivers
 * (Google Maps, Mapbox, MapLibre) register through the
 * `gutensuite_map_register_providers` action.
 */
class ProviderRegistry
{
    private static $instance = null;

    /**
     * @var ProviderInterface[]
     */
    private $providers = [];

    public static function instance(): ProviderRegistry
    {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct()
    {
    }

    /**
     * Register a provider driver. Later registrations with the same
     * id replace earlier ones (last one wins), allowing overrides.
     *
     * @param ProviderInterface $provider
     * @return void
     */
    public function register(ProviderInterface $provider)
    {
        $this->providers[$provider->getId()] = $provider;
    }

    /**
     * Fetch a registered provider by id.
     *
     * @param string $id
     * @return ProviderInterface|null
     */
    public function get(string $id)
    {
        return $this->providers[$id] ?? null;
    }

    /**
     * All registered providers keyed by id.
     *
     * @return ProviderInterface[]
     */
    public function all(): array
    {
        return $this->providers;
    }

    /**
     * Providers formatted for admin UI dropdowns.
     *
     * @return array<int, array{id: string, label: string}>
     */
    public function toChoices(): array
    {
        $choices = [];
        foreach ($this->providers as $provider) {
            $choices[] = ['id' => $provider->getId(), 'label' => $provider->getLabel()];
        }
        return $choices;
    }
}
