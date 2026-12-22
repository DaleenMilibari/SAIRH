#!/bin/bash
# Preview the website on this computer (needs Node.js). The real site runs on IIS.
cd "$(dirname "$0")/AIE/AIE" && node server.js
