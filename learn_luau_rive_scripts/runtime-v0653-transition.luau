type Crossfade = { progress: number }

local function changed(self: Crossfade, from: TransitionChild?, to: TransitionChild?, direction: number)
    self.progress = 0
end

local function advance(self: Crossfade, seconds: number): boolean
    self.progress = math.min(1, self.progress + seconds / 0.25)
    return self.progress < 1
end

local function draw(self: Crossfade, renderer: Renderer, from: TransitionChild?, to: TransitionChild?)
    if from then
        renderer:save()
        renderer:modulateOpacity(1 - self.progress)
        from:draw(renderer)
        renderer:restore()
    end
    if to then
        renderer:save()
        renderer:modulateOpacity(self.progress)
        to:draw(renderer)
        renderer:restore()
    end
end

return function(): Transition<Crossfade>
    return { progress = 0, changed = changed, advance = advance, draw = draw }
end
