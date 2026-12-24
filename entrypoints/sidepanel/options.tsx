import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Settings } from "@/lib/engine";
export const samples = {
  original: "原始文案",
  short: "单个汉字",
  empty: "空白内容",
  token: "连续英文串",
  german: "德语长文案",
  arabic: "阿拉伯语",
  emoji: "组合 Emoji",
};
export const defaults: Settings = {
  text: 100,
  font: 100,
  numbers: false,
  images: false,
};
export const presets: Record<string, Partial<Settings>> = {
  长文案与金额: { text: 300, numbers: true },
  大字阅读: { font: 175, systemFont: true },
  德语扩展: { sample: "german", text: 150 },
  阿语镜像: { sample: "arabic", rtl: true },
  无图灰阶: { hideImages: true, grayscale: true },
  连续长串: { sample: "token", text: 200 },
};
export function Choice<T extends string>({
  label,
  options,
  value,
  change,
  disabled,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  change: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <Select
      disabled={disabled}
      value={value}
      onValueChange={(v) => change(v as T)}
    >
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectGroup>
          {(Object.keys(options) as T[]).map((key) => (
            <SelectItem key={key} value={key}>
              {options[key]}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
