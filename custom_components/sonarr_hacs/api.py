# custom_components/sonarr_hacs/api.py
from __future__ import annotations

import aiohttp


class SonarrApi:
    def __init__(self, host: str, api_key: str, session: aiohttp.ClientSession) -> None:
        self._base = host.rstrip("/") + "/api/v3"
        self._headers = {"X-Api-Key": api_key}
        self._session = session

    async def _request(self, method: str, endpoint: str, **kwargs):
        url = f"{self._base}{endpoint}"
        async with self._session.request(
            method, url, headers=self._headers, **kwargs
        ) as resp:
            resp.raise_for_status()
            if resp.status == 204:
                return None
            try:
                return await resp.json()
            except aiohttp.ContentTypeError:
                # Some endpoints (e.g. DELETE) return 200 with an empty or
                # non-JSON body — nothing to decode.
                return None

    async def get_series(self) -> list[dict]:
        return await self._request("GET", "/series")

    async def search_series(self, term: str) -> list[dict]:
        return await self._request("GET", "/series/lookup", params={"term": term})

    async def add_series(self, payload: dict) -> dict:
        return await self._request("POST", "/series", json=payload)

    async def delete_series(self, series_id: int, delete_files: bool = False) -> None:
        params = {"deleteFiles": "true"} if delete_files else None
        try:
            await self._request("DELETE", f"/series/{series_id}", params=params)
        except aiohttp.ClientResponseError as err:
            # A 404 means the series is already gone — the desired end state.
            # Treat deletion as idempotent so the card reports success and refreshes.
            if err.status != 404:
                raise

    async def send_command(self, name: str, **kwargs) -> dict:
        return await self._request("POST", "/command", json={"name": name, **kwargs})

    async def get_quality_profiles(self) -> list[dict]:
        return await self._request("GET", "/qualityprofile")

    async def get_root_folders(self) -> list[dict]:
        return await self._request("GET", "/rootfolder")

    async def get_queue(self) -> list[dict]:
        data = await self._request("GET", "/queue", params={"pageSize": 1000})
        return data.get("records", []) if data else []

    async def toggle_series_monitored(self, series_id: int, monitored: bool) -> None:
        series = await self._request("GET", f"/series/{series_id}")
        series["monitored"] = monitored
        await self._request("PUT", f"/series/{series_id}", json=series)

    async def toggle_season_monitored(
        self, series_id: int, season_number: int, monitored: bool
    ) -> None:
        series = await self._request("GET", f"/series/{series_id}")
        for season in series.get("seasons", []):
            if season.get("seasonNumber") == season_number:
                season["monitored"] = monitored
        await self._request("PUT", f"/series/{series_id}", json=series)

    async def trigger_series_search(self, series_id: int) -> None:
        await self.send_command("SeriesSearch", seriesId=series_id)

    async def trigger_season_search(self, series_id: int, season_number: int) -> None:
        await self.send_command("SeasonSearch", seriesId=series_id, seasonNumber=season_number)

    async def test_connection(self) -> bool:
        try:
            await self._request("GET", "/system/status")
            return True
        except aiohttp.ClientError:
            return False
