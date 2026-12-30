# RFID Parking Console

Web dashboard for an RFID parking system, inspired by the SSLMS dashboard. Built with React + Vite.
**Demo mode only:** data stays in your browser and there is no backend yet.

## Run
    npm install
    npm run dev
Open http://localhost:5173 and sign in with `admin` / `admin123`.

## How it works
1. Each car carries a UHF (EPC Gen2) tag registered on the Vehicles screen.
2. A tag read at the gate starts a session and assigns the lowest free slot.
3. The next read ends it and charges per started hour.

## Screens
| Screen | What you can do |
|---|---|
| Overview | Slot occupancy, collections, simulated gate scans |
| Vehicles | Add, search, delete, export CSV |
| Reports | Entry/exit history and fees, export CSV |
| Settings | Hourly rate, slot count, reset data |

## Hardware
- SparkFun M6E Nano (SEN-14066) is retired; its replacement is the M7E Hecto (WRL-24738).
- ESP32 board, UHF tags, external antenna for gate distance, suitable power supply.
- `firmware/gate.ino` prints each tag's EPC over USB serial. It does not yet send it to the dashboard.
- Check SparkFun's hookup guide for wiring, power and the serial jumper before connecting.

## Next
Backend API (to receive gate reads), real login, Android app.
