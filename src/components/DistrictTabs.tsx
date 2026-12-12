import { useRef, type KeyboardEvent } from "react";
import { DISTRICT_IDS, DISTRICT_START } from "../game/config";
import type { DistrictId } from "../game/types";

type Props = Readonly<{
	selected: DistrictId;
	onSelect: (district: DistrictId) => void;
	panelId: string;
}>;

export const tabId = (district: DistrictId) => `district-tab-${district}`;

export function DistrictTabs({ selected, onSelect, panelId }: Props) {
	const tabs = useRef(new Map<DistrictId, HTMLButtonElement>());

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const index = DISTRICT_IDS.indexOf(selected);
		const last = DISTRICT_IDS.length - 1;
		const target = {
			ArrowRight: index === last ? 0 : index + 1,
			ArrowLeft: index === 0 ? last : index - 1,
			Home: 0,
			End: last,
		}[event.key];
		const next = target === undefined ? undefined : DISTRICT_IDS[target];
		if (!next) return;
		event.preventDefault();
		onSelect(next);
		tabs.current.get(next)?.focus();
	};

	return (
		<div className="district-tabs" role="tablist" aria-label="Districts" onKeyDown={onKeyDown}>
			{DISTRICT_IDS.map((id) => (
				<button
					key={id}
					ref={(node) => {
						if (node) tabs.current.set(id, node);
						else tabs.current.delete(id);
					}}
					type="button"
					role="tab"
					id={tabId(id)}
					aria-selected={id === selected}
					aria-controls={panelId}
					tabIndex={id === selected ? 0 : -1}
					className="district-tab"
					onClick={() => onSelect(id)}
				>
					{DISTRICT_START[id].name}
				</button>
			))}
		</div>
	);
}
