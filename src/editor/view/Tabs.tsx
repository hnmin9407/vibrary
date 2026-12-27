interface TabsProps<T> {
  tabs: { value: T; name: string }[]
  value: string
  set: (value: T) => void
}
/** 패널 위쪽에서 내용을 바꾸는 탭 */
export const Tabs = <T extends string>({ tabs, value, set }: TabsProps<T>) => (
  <div className="tabs" role="tablist">
    {tabs.map(tab => (
      <button
        key={tab.value}
        className="hit"
        role="tab"
        aria-selected={tab.value === value}
        onClick={() => set(tab.value)}
      >
        {tab.name}
      </button>
    ))}
  </div>
)
