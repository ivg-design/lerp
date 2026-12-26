type ScrollView = { offset: number, context: Context? }

local function init(self: ScrollView, context: Context): boolean
    self.context = context
    return true
end

local function pointerScroll(self: ScrollView, event: ScrollEvent)
    self.offset += event.delta.y
    print("Scroll offset", self.offset)
    event:hit()
    local context = self.context
    if context then context:markNeedsUpdate() end
end

return function(): Node<ScrollView>
    return { offset = 0, context = nil, init = init, pointerScroll = pointerScroll }
end
