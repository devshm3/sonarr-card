# tests/test_config_flow.py
from unittest.mock import patch
from homeassistant import config_entries
from custom_components.sonarr_hacs.const import DOMAIN


async def test_form_shows_on_init(hass):
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] == "form"
    assert result["step_id"] == "user"
    assert "host" in result["data_schema"].schema
    assert "api_key" in result["data_schema"].schema


async def test_successful_config_creates_entry(hass):
    with patch(
        "custom_components.sonarr_hacs.config_flow.SonarrApi.test_connection",
        return_value=True,
    ):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result2 = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {"host": "http://localhost:8989", "api_key": "test-key", "name": "My Sonarr"},
        )
    assert result2["type"] == "create_entry"
    assert result2["data"]["host"] == "http://localhost:8989"
    assert result2["data"]["name"] == "My Sonarr"


async def test_cannot_connect_shows_error(hass):
    with patch(
        "custom_components.sonarr_hacs.config_flow.SonarrApi.test_connection",
        return_value=False,
    ):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result2 = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {"host": "http://bad:8989", "api_key": "bad-key", "name": "Sonarr"},
        )
    assert result2["type"] == "form"
    assert result2["errors"]["base"] == "cannot_connect"
