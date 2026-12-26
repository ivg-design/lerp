--!strict
type Selection = { target: Input<NodeRef> }

local function update(self: Selection)
    local node = self.target:get()
    if not node then return end
    local low, high = node:worldBounds()
    print(node.name, high.x - low.x, high.y - low.y)
end

return function(): Node<Selection>
    return { target = late(), update = update }
end
