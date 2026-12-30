// SPDX-License-Identifier: GPL-3.0-or-later
// tile stream reader; format and formulas = ../STREAM.md, same arithmetic as soft.rt
// samplers bind to 1.. in declaration order (shade/LANG.md)

in vec2 uv;
out vec4 color;
uniform sampler2D data;
uniform sampler2D back;
uniform sampler2D image0;
uniform sampler2D image1;
uniform sampler2D image2;
uniform sampler2D image3;

vec4 fetch(int i) {
    return texelFetch(data, ivec2(i % 4096, i / 4096), 0);
}

float area(float u) {
    if (u <= 0.0) { return 0.0; }
    if (u < 1.0) { return u * u / 2.0; }
    return u - 0.5;
}

float mean_cover(float ua, float ub) {
    if (ua >= 1.0 && ub >= 1.0) { return 1.0; }
    if (ua <= 0.0 && ub <= 0.0) { return 0.0; }
    if (abs(ub - ua) < 0.001) { return clamp((ua + ub) / 2.0, 0.0, 1.0); }
    return (area(ub) - area(ua)) / (ub - ua);
}

float seg_area(vec4 s, float right, float top) {
    float ya = clamp(s.y, top, top + 1.0);
    float yb = clamp(s.w, top, top + 1.0);
    float dy = yb - ya;
    if (dy == 0.0) { return 0.0; }
    float xa = s.x + (s.z - s.x) * ((ya - s.y) / (s.w - s.y));
    float xb = s.x + (s.z - s.x) * ((yb - s.y) / (s.w - s.y));
    return dy * mean_cover(right - xa, right - xb);
}

float coverage(vec4 c0, vec4 c1, int i, int j) {
    float w = c1.y;
    int cover = int(c1.x);
    if (cover != 0) {
        vec4 t = fetch(cover + j / 4);
        int k = j % 4;
        if (k == 0) { w += t.x; } else if (k == 1) { w += t.y; } else if (k == 2) { w += t.z; } else { w += t.w; }
    }
    int first = int(c0.y);
    int n = int(c0.z);
    for (int s = 0; s < n; s++) {
        w += seg_area(fetch(first + s), float(i) + 1.0, float(j));
    }
    w = abs(w);
    if (c1.z == 1.0) {
        float t = w - 2.0 * floor(w / 2.0);
        if (t > 1.0) { return 2.0 - t; }
        return t;
    }
    return min(w, 1.0);
}

float extend(float mode, float t) {
    if (mode == 1.0) { return t - floor(t); }
    if (mode == 2.0) {
        float u = t - 2.0 * floor(t / 2.0);
        if (u > 1.0) { return 2.0 - u; }
        return u;
    }
    return t;
}

vec4 gradient(int first, int n, float t) {
    if (t <= fetch(first).x) { return fetch(first + 1); }
    int last = first + 2 * (n - 1);
    if (t >= fetch(last).x) { return fetch(last + 1); }
    for (int s = first; s < last; s += 2) {
        float t1 = fetch(s + 2).x;
        if (t < t1) {
            float t0 = fetch(s).x;
            return mix(fetch(s + 1), fetch(s + 3), (t - t0) / (t1 - t0));
        }
    }
    return fetch(last + 1);
}

ivec2 image_size(int slot) {
    if (slot == 0) { return textureSize(image0, 0); }
    if (slot == 1) { return textureSize(image1, 0); }
    if (slot == 2) { return textureSize(image2, 0); }
    return textureSize(image3, 0);
}

vec4 image_texel(int slot, int x, int y) {
    if (slot == 0) { return texelFetch(image0, ivec2(x, y), 0); }
    if (slot == 1) { return texelFetch(image1, ivec2(x, y), 0); }
    if (slot == 2) { return texelFetch(image2, ivec2(x, y), 0); }
    return texelFetch(image3, ivec2(x, y), 0);
}

vec4 image(vec4 p3, vec2 q) {
    int slot = int(p3.x);
    ivec2 size = image_size(slot);
    float sx = clamp(q.x / p3.y, 0.0, 1.0) * float(size.x);
    float sy = clamp(q.y / p3.z, 0.0, 1.0) * float(size.y);
    int mx = size.x - 1;
    int my = size.y - 1;
    if (p3.w == 0.0) {
        return image_texel(slot, min(int(sx), mx), min(int(sy), my));
    }
    float lx = floor(sx - 0.5);
    float ly = floor(sy - 0.5);
    float fx = sx - 0.5 - lx;
    float fy = sy - 0.5 - ly;
    int x0 = clamp(int(lx), 0, mx);
    int y0 = clamp(int(ly), 0, my);
    int x1 = clamp(int(lx) + 1, 0, mx);
    int y1 = clamp(int(ly) + 1, 0, my);
    vec4 low = mix(image_texel(slot, x0, y0), image_texel(slot, x1, y0), fx);
    vec4 high = mix(image_texel(slot, x0, y1), image_texel(slot, x1, y1), fx);
    return mix(low, high, fy);
}

vec4 paint(int first, vec4 p0, vec2 p) {
    vec4 rgba = fetch(first + 4);
    if (p0.x == 0.0) { return rgba; }
    vec4 m = fetch(first + 1);
    vec4 o = fetch(first + 2);
    vec4 p3 = fetch(first + 3);
    vec2 q = vec2(m.x * p.x + m.z * p.y + o.x, m.y * p.x + m.w * p.y + o.y);
    if (p0.x == 3.0) { return image(p3, q) * rgba; }
    vec2 v = q - p3.xy;
    float t = 0.0;
    if (p0.x == 1.0) {
        vec2 d = p3.zw - p3.xy;
        t = dot(v, d) / dot(d, d);
    } else {
        t = sqrt(dot(v, v)) / p3.z;
    }
    return gradient(first + 5, int(p0.w), extend(p0.z, t)) * rgba;
}

vec4 blend(float mode, vec4 s, vec4 d) {
    if (mode == 1.0) {
        vec4 r = s + d;
        return vec4(r.x, r.y, r.z, min(r.w, 1.0));
    }
    if (mode == 2.0) { return s * d + s * (1.0 - d.w) + d * (1.0 - s.w); }
    if (mode == 3.0) { return s + d - s * d; }
    return s + d * (1.0 - s.w);
}

void main() {
    vec4 head = fetch(0);
    int x = int(uv.x * head.x);
    int y = int(uv.y * head.y);
    vec4 d = fetch(2);
    if (fetch(1).x == 1.0) { d = texelFetch(back, ivec2(x, y), 0); }
    vec4 tile = fetch(4 + (y / 16) * int(head.z) + x / 16);
    int first = int(tile.x);
    int n = int(tile.y);
    vec2 centre = vec2(float(x) + 0.5, float(y) + 0.5);
    float k = 1.0;
    for (int c = 0; c < n; c++) {
        vec4 c0 = fetch(first + 2 * c);
        if (c0.x == 4.0) {
            k = 1.0;
        } else {
            float cov = coverage(c0, fetch(first + 2 * c + 1), x % 16, y % 16);
            if (c0.x == 1.0) {
                int p = int(c0.w);
                vec4 p0 = fetch(p);
                d = blend(p0.y, paint(p, p0, centre) * (cov * k), d);
            } else if (c0.x == 2.0) {
                k = cov;
            } else {
                k = k * cov;
            }
        }
    }
    color = d;
}
