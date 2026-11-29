import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { RATES, usePlayer } from "../player.tsx";
import { Check } from "./Icons.tsx";

const RATE_ITEMS = RATES.map((r) => ({ value: r, label: `${r}×` }));

/** Hands-free and playback speed: in the player bar on wide screens, on the playing course's page on phones. */
export function PlayerSettings() {
  const player = usePlayer();
  return (
    <>
      <Toggle
        className="speed"
        pressed={player.handsFree}
        onPressedChange={player.setHandsFree}
        aria-label="Hands-free: review questions wait for the end of the episode"
        title="Hands-free: review questions wait for the end of the episode"
        data-test="hands-free"
      >
        {player.handsFree ? "Hands-free on" : "Hands-free off"}
      </Toggle>
      <Select.Root
        items={RATE_ITEMS}
        value={player.rate}
        onValueChange={(v) => {
          if (v !== null) player.setRate(v);
        }}
      >
        <Select.Trigger className="speed" aria-label="Playback speed" data-test="rate">
          <Select.Value />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner side="top" sideOffset={8} alignItemWithTrigger={false} className="menu-positioner">
            <Select.Popup className="menu">
              <Select.List>
                {RATE_ITEMS.map((r) => (
                  <Select.Item key={r.value} value={r.value} className="menu__item" data-test={`rate-${r.value}`}>
                    <Select.ItemText>{r.label}</Select.ItemText>
                    <Select.ItemIndicator className="menu__tick">
                      <Check width={16} height={16} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </>
  );
}
