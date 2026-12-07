"""
Compile les données météorologiques réelles d'Oujda (8760 h ERA5 2025 + 2026 journalier)
en un fichier JSON compact et optimisé pour le simulateur thermique dynamique navigateur.
"""
from pathlib import Path
import json
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main():
    d25 = json.loads((ROOT / "data" / "oujda_hourly_2025.json").read_text(encoding="utf-8"))
    d26 = json.loads((ROOT / "data" / "oujda_daily_2026.json").read_text(encoding="utf-8"))

    h = d25["hourly"]
    t = [round(float(x), 1) for x in h["temperature_2m"]]
    ghi = [round(float(x), 1) for x in h["shortwave_radiation"]]
    dni = [round(float(x), 1) for x in h["direct_normal_irradiance"]]
    dhi = [round(float(x), 1) for x in h["diffuse_radiation"]]
    rh = [round(float(x), 0) for x in h["relative_humidity_2m"]]

    # Agrégation mensuelle 2025 (températures, DJU chauffage base 18°C, DJU froid base 24°C, GHI kWh/m²)
    month_names = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"]
    month_days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    monthly_2025 = []
    idx = 0
    for m_i, days in enumerate(month_days):
        hrs = days * 24
        t_m = np.array(t[idx:idx + hrs])
        g_m = np.array(ghi[idx:idx + hrs])
        rh_m = np.array(rh[idx:idx + hrs])
        # Degrés-jours journaliers
        t_daily = t_m.reshape(days, 24).mean(axis=1)
        hdd = float(np.maximum(0.0, 18.0 - t_daily).sum())
        cdd = float(np.maximum(0.0, t_daily - 24.0).sum())
        monthly_2025.append({
            "month": month_names[m_i],
            "tMean": round(float(t_m.mean()), 1),
            "tMin": round(float(t_m.min()), 1),
            "tMax": round(float(t_m.max()), 1),
            "ghiKwhM2": round(float(g_m.sum() / 1000.0), 1),
            "rhMean": round(float(rh_m.mean()), 0),
            "hdd18": round(hdd, 0),
            "cdd24": round(cdd, 0),
        })
        idx += hrs

    # Agrégation mensuelle 2026 (Jan -> Nov 2026 réel Open-Meteo Oujda)
    daily26 = d26["daily"]
    m26_map = {}
    for i, dt in enumerate(daily26["time"]):
        mk = int(dt[5:7]) - 1
        m26_map.setdefault(mk, {"tmin": [], "tmax": [], "tmean": [], "rad": []})
        if daily26["temperature_2m_min"][i] is not None:
            m26_map[mk]["tmin"].append(daily26["temperature_2m_min"][i])
            m26_map[mk]["tmax"].append(daily26["temperature_2m_max"][i])
            m26_map[mk]["tmean"].append(daily26["temperature_2m_mean"][i])
        if daily26["shortwave_radiation_sum"][i] is not None:
            m26_map[mk]["rad"].append(daily26["shortwave_radiation_sum"][i])

    monthly_2026 = []
    for mk in sorted(m26_map.keys()):
        v = m26_map[mk]
        monthly_2026.append({
            "month": month_names[mk],
            "tMean2026": round(float(np.mean(v["tmean"])), 1),
            "tMin2026": round(float(np.min(v["tmin"])), 1),
            "tMax2026": round(float(np.max(v["tmax"])), 1),
            # MJ/m²/day -> kWh/m²/month (1 kWh = 3.6 MJ)
            "ghiKwhM2_2026": round(float(np.sum(v["rad"]) / 3.6), 1),
        })

    # Série horaire 2026 réelle (ERA5 Open-Meteo, du 1er janvier à la dernière heure disponible).
    # Générée par : archive-api.open-meteo.com, mêmes variables que 2025 (data/oujda_hourly_2026.json).
    hourly_2026 = None
    p26 = ROOT / "data" / "oujda_hourly_2026.json"
    if p26.exists():
        h26 = json.loads(p26.read_text(encoding="utf-8"))["hourly"]
        n = max(i for i, v in enumerate(h26["temperature_2m"]) if v is not None) + 1
        cut = lambda k, d=1: [round(float(x), d) if d else round(float(x)) for x in h26[k][:n]]
        hourly_2026 = {
            "until": h26["time"][n - 1],
            "t": cut("temperature_2m"),
            "ghi": cut("shortwave_radiation"),
            "dni": cut("direct_normal_irradiance"),
            "dhi": cut("diffuse_radiation"),
            "rh": cut("relative_humidity_2m", 0),
        }

    out = {
        "meta": {
            "station": "Open-Meteo grid point near Oujda (no station data)",
            "lat": d25["latitude"],  # grid point of the reanalysis, not the site
            "lon": d25["longitude"],
            "altitude": d25["elevation"],
            "sourceHourly": "Open-Meteo archive (reanalysis) 2025, 8 760 h",
            "source2026": "Open-Meteo archive (reanalysis) 2026, hourly to 5 Dec, daily to 30 Nov",
            "tMin": min(t),
            "tMax": max(t),
            "tMean": round(float(np.mean(t)), 1),
            "annualGhiKwhM2": round(float(np.sum(ghi) / 1000.0), 0),
        },
        "monthly2025": monthly_2025,
        "monthly2026": monthly_2026,
        "hourly2026": hourly_2026,
        # Tableaux horaires compacts (8760 valeurs) pour la simulation d'Euler en direct dans le navigateur
        "hourly": {
            "t": t,
            "ghi": ghi,
            "dni": dni,
            "dhi": dhi,
            "rh": rh,
        },
    }

    out_path = OUT_DIR / "oujda-weather.json"
    out_path.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
