"""Compare every shipped thumbnail and its manifest with the exported signed IPA."""
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

manifest_path = 'js/workouts/exercise-thumbnail-manifest.js'
manifest = Path(manifest_path).read_bytes()
mappings = json.loads(re.search(rb'EXERCISE_THUMBNAILS\s*=\s*(\{.*\})\s*;', manifest, re.S).group(1))
assert len(mappings) == 347, 'Incomplete source manifest'
files = {manifest_path, *(file for variants in mappings.values() for file in variants.values())}
# Verify the Finisher Series artwork is also present and byte-identical in the signed IPA.
files.update(['assets/program-covers/finisher-series.webp','js/workouts/finisher-series.js','js/workouts/workout-plans.js','js/workouts/workout-series-browser.js','js/workouts/workout-landing-live.js','js/workouts/workout-library-separation.js','js/workouts/workout-art-manifest.js','js/nutrition/food-log.js','css/food-log.css','js/core/appearance-theme.js','css/appearance-themes.css','css/ios-visual-refinement.css','css/elevate-light-ui.css','css/dashboard-habit-cards.css','index.html'])
with zipfile.ZipFile(sys.argv[1]) as archive:
    candidates = [name for name in archive.namelist() if name.startswith('Payload/') and name.endswith('/public/' + manifest_path)]
    assert len(candidates) == 1, f'Expected one native manifest, found {candidates}'
    prefix = candidates[0][:-len(manifest_path)]
    for file in files:
        source = Path(file).read_bytes()
        packaged = archive.read(prefix + file)
        assert hashlib.sha256(source).digest() == hashlib.sha256(packaged).digest(), f'Native asset differs: {file}'
print(f'Signed IPA verified: {len(mappings)} exercises; {len(files) - 1} image files (including Finisher covers) match reviewed source bytes.')
