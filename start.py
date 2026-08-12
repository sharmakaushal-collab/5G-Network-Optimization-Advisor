#!/usr/bin/env python3
"""
start.py - Convenience launcher.
Run:  python start.py
Starts the Flask backend on port 5000.
Open the frontend separately with: cd frontend && npm start
"""
import subprocess
import sys
import os

if __name__ == "__main__":
    backend_dir = os.path.join(os.path.dirname(__file__), "backend")
    print("=" * 60)
    print("  5G Network Optimization Advisor")
    print("  Starting Flask backend on http://localhost:5000")
    print("=" * 60)
    subprocess.run([sys.executable, "app.py"], cwd=backend_dir)
