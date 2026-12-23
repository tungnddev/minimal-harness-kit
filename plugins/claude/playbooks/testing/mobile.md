<!-- Generated from core/testing/playbooks/mobile.md; edit core/ or adapters/ and run npm run build:plugins. -->

# Mobile testing playbook

Default tool: Maestro, YAML flows that drive the installed app on an emulator or simulator; an end-to-end tool the project already uses (Patrol, `integration_test`, Detox, Appium) wins. Unit and widget tests are not a kind of this layer: don't propose them.

Run on an Android emulator and, for the smoke flow, an iOS simulator. Not run yet: feature flows on iOS, extra devices, and the permission, wrong-state, push, camera and device-input notes. Say so in the review.

## Applies when

The repository builds a mobile app: Flutter, React Native, or native Android or iOS.

## Ask

- Devices: an Android phone emulator (default); add an iOS simulator, a tablet or a foldable only for platforms and layouts the app supports. Each extra device is one more run of the same flows.

## Start/stop

- A backend in this repository starts as the backend playbook says; a service on a target is never started.
- Use a booted emulator or simulator (`adb devices`; `xcrun simctl list devices booted`). When none is booted, start one of the developer's existing devices in the background and shut it down when the run ends:
  - Android: `emulator -list-avds`, then `emulator -avd <name> -read-only -no-window -no-audio`, stopped with `adb emu kill`. `emulator` is in the SDK's `emulator/` folder; `android/local.properties` names the SDK.
  - iOS: `xcrun simctl boot <udid>`, stopped with `xcrun simctl shutdown <udid>`.
  - `maestro start-device` creates a new device and needs the Android command-line tools (`sdkmanager`): use it only when the machine has no device.
- Build the debug variant that points at the target, with the project's own command, and install it. A device that was already running is the developer's: ask before installing over their app, which replaces their login.
- The build selects the backend: an entrypoint, flavor, scheme, build config or `--dart-define`. Use only the switches the project has; never edit code or config to point the app elsewhere. A local target is a build that points at the developer's machine: `localhost` on an iOS simulator, `10.0.2.2` on an Android emulator, or a tunnel.

## Design

- Few flows: one per screen journey, grouping acceptance criteria that share setup, about five checks at most per flow.
- The action under test goes through the app, as its user. Another role's actions, such as a customer's order or an admin's approval, go through the backend API, logged in as that role.
- Read the result back on screen, and with an API read for what the screen doesn't show.

## Run

- Files: `<tests>/mobile/<feature>.yaml`; shared steps, such as the login, in `<tests>/mobile/common/`.
- From the repository root, through the project's script: `<tests>/mobile/run.sh <values file> .evidence/<yyyy-mm-dd_HHmm>_<feature> <tests>/mobile/<feature>.yaml`. The values file is `<tests>/.env.<target>` in a client repository, `<tests>/.env` with one local target, and `-` for an app with no values.
- Put `DEVICE=<id>` before the script when more than one device is booted.

## Evidence

- Flows take their own screenshots with a bare name, `takeScreenshot: <case>_<nn>-<step>`, one per checkpoint; a failing run adds `<flow>_99-failure.png`. Extra devices add the device: `<case>_<nn>-<step>@tablet`.
- Maestro's own output records every typed value, passwords included. Never run `maestro test` without the script, never use `--format` or `--output`, never keep Maestro's console output unfiltered, and never copy from `~/.maestro/`.

## Tool notes

- Prepare and read back through the API inside the flow: `runScript` with Maestro's JavaScript `http` calls, values from `-e`, and results passed on through `output` (`${output.orderId}`). Scripts can't import each other, but the scripts of one flow share `output`: the login helper stores each role's token there, and later scripts reuse it.
- `runScript` runs on this machine, not on the device: its `BASE_URL` must answer from here (`localhost` or a tunnel), even when the build reaches the backend at `10.0.2.2`.
- Selectors: the app's ids (a Flutter `Semantics` `identifier`, as Maestro can't see a `Key`; an Android resource id; an iOS accessibility id), else the visible text in the app's locale, from its translation files.
- Text selectors match the whole text as a regular expression: a label with a required marker or a counter (`Phone*`, `Pending (3)`) needs a trailing `.*`; escape `(`, `)` and `.` in literal text.
- Flutter adds to the text it reports: a tab reads `<label>\nTab 1 of 2` in the app's locale, and a list tile or tappable card often merges its texts into one label. Match a tab with `<label>.*` and a value on a card with `.*<value>.*`.
- When a selector fails, read the screen with `maestro hierarchy` before changing the flow: the displayed text can differ from the translation file, such as an uppercase button.
- Grant permissions at launch: `launchApp: { permissions: { all: allow } }`. A permission prompt or banner under test launches with that permission denied, such as `{ notifications: deny }`.
- A wrong state: change it with `runScript` after the screen has loaded, then act.
- A push notification: on Android, `adb shell dumpsys notification --noredact` lists what was posted; print only the `android.title` and `android.text` lines of the app's own notifications. The emulator needs a Google Play system image to receive FCM. An iOS simulator receives real pushes on a Mac with Apple silicon and Xcode 14 or later; `xcrun simctl push` delivers a local payload, which checks how the app shows it, not what the backend sends.
- A camera step: when the app can also pick from the gallery, `adb push` an image to the device and pick it; otherwise it is a manual check.
- A device input (a location, a fingerprint or face, an in-app purchase, a lost connection): the emulator's or simulator's controls and the store's test accounts; with neither, it is a manual check.
- `clearState` logs the app out. Each flow logs in through the UI with `runFlow: common/login.yaml`, unless login is under test. With no scriptable login, flows keep the session the user created once on the device and never run `clearState`.
- Wait with `extendedWaitUntil` on an element. Dialogs that may appear after login get optional taps.
- Clean up in `onFlowComplete`, which also runs when the flow fails.
- `RUN` is 8 digits with no leading zero, new on every run: build unique values from it, such as a phone made of `09` followed by `RUN`.

## Setup if missing

- Maestro has no initializer and no config file: an install hint (`curl -fsSL "https://get.maestro.mobile.dev" | bash`), then `<tests>/mobile/common/login.yaml` with the test variant's app id and the login steps.
- Shared helpers in `<tests>/mobile/common/`:
  - `api_login.js` logs the role named in its `env` in through the API and stores the token in `output`;
  - `check_identities.js` checks each identity's notes in `data.md`, printing only status fields;
  - per entity under test, `api_create_<entity>.js` and `api_cleanup_<entity>.js`, the cleanup run from `onFlowComplete`.

  `data.md` names each helper and its endpoint. An app with no target gets UI steps in `common/` instead.
- The smoke flow, `<tests>/mobile/smoke.yaml`: `runFlow: common/login.yaml` and `check_identities.js`, then the main entity's list on screen, or the record `api_create_<entity>.js` made, found by its tag and removed by `api_cleanup_<entity>.js` from `onFlowComplete`; an app with no target creates its record through the UI.
- The run script, `<tests>/mobile/run.sh` (executable), that the skill's run line uses. Copy it unchanged: it holds no project values.

  ```bash
  #!/usr/bin/env bash
  # Runs Maestro flows and keeps only their screenshots as evidence.
  # Usage, from the repository root: <tests>/mobile/run.sh <values file, or - for none> <evidence folder> <flow>...
  # Maestro's own output records every typed value, passwords included: it goes to a temporary
  # folder that is deleted when the run ends; typed text and Java stack traces are dropped from the console.
  set -euo pipefail
  values=$1 evidence=$2; shift 2
  tests=$(cd "$(dirname "$0")/.." && pwd)
  # Values are read as text, never run as shell: a value may hold spaces; one pair of outer quotes is dropped.
  if [ "$values" != - ]; then
    dq='^"(.*)"$' sq="^'(.*)'$"
    while IFS= read -r line || [ -n "$line" ]; do
      [[ $line =~ ^([A-Z][A-Z0-9_]*)=(.*)$ ]] || continue
      name=${BASH_REMATCH[1]} value=${BASH_REMATCH[2]}
      if [[ $value =~ $dq || $value =~ $sq ]]; then value=${BASH_REMATCH[1]}; fi
      export "$name=$value"
    done < "$values"
  fi
  args=(-e "RUN=$(( $(date +%s) % 90000000 + 10000000 ))")
  for name in $(grep -oE '^[A-Z][A-Z0-9_]*=' "$tests/.env.example" | tr -d =); do
    args+=(-e "$name=${!name-}")
  done
  out=$(mktemp -d)
  trap 'rm -rf "$out"' EXIT
  mkdir -p "$evidence"
  set +e
  maestro ${DEVICE:+--device "$DEVICE"} test --test-output-dir "$out/test" --debug-output "$out/debug" \
    "${args[@]}" "$@" 2>&1 | grep -viE 'input text|^[[:space:]]+at '
  status=${PIPESTATUS[0]}
  set -e
  find "$out" -path '*/takeScreenshot/*' -name '*.png' -exec cp {} "$evidence/" \;
  # Maestro's capture of a failing step, renamed: its own name repeats the step, typed text included.
  # Only for a failed run: an optional step that found nothing leaves a capture too.
  if [ "$status" -ne 0 ]; then
    find "$out" -path '*/screenshots/*' -name '*.png' | sort | while read -r shot; do
      flow=$(basename "$(dirname "$(dirname "$shot")")")
      dest="$evidence/${flow}_99-failure.png" i=2
      while [ -e "$dest" ]; do dest="$evidence/${flow}_99-failure-$i.png" i=$((i + 1)); done
      cp "$shot" "$dest"
    done
  fi
  exit "$status"
  ```

- When the screens under test have no ids, suggest adding them in the review; don't change product code.
