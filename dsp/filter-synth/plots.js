"use strict";
(() => {
    const pi = Math.PI;
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const basic = ["lp","clp","tlp","ap","cap","tap"];

    // Angles are in multiples of pi, time is a fraction of the clip.
    function poles(kind, u) {
        const s = Math.sin(pi*u)**2;
        const a = .08 + .84*s;
        const mirror = values => values.concat(values.map(v => -v));
        const wave = (k, phase) => .5 + .435*Math.sin(2*pi*k*u + phase);
        const upper = [wave(1,0), wave(2,.8), wave(3,2)];
        const grid = [.125,.375,.625,.875];
        switch (kind) {
            case "lp": return [.05+.92*u, [0]];
            case "clp": return [.05+.92*u, [1/3]];
            case "ap": return [.05+.9*u, [0]];
            case "cap": return [.05+.9*u, [-1/3]];
            case "tlp":
            case "tap": return [.85, mirror([.08+.84*u])];
            case "single": return [.82, mirror([a])];
            case "linked": return [.82, mirror([a-.065,a,a+.065])];
            case "paired":
            case "independent": return [.82, mirror(upper)];
            case "unpaired": return [.82, upper.concat([-wave(4,.3),-wave(5,1.4),-wave(2,2.7)])];
            case "split": return [.82, [0,.23,-.12,.41,.18,.09].map((d,k)=>(k+.5)/3+s*d)];
            case "rotate": return [.82, [.04,.12,.28,.53,1.2,1.62].map(v=>v+2*s)];
            case "symmetric": return [.82, mirror(grid.map(v=>.5+(v-.5)*s))];
            case "radius": return [.98*(1-s), mirror(grid)];
        }
    }

    function coefficients(r, angles, low) {
        const re = new Float64Array(32);
        const im = new Float64Array(32);
        re[0] = 1;
        for (const angle of angles) {
            const x = r*Math.cos(pi*angle);
            const y = r*Math.sin(pi*angle);
            let prevX = 0, prevY = 0;
            for (let i=0; i<re.length; ++i) {
                const a = re[i], b = im[i];
                const c = low ? a : prevX-x*a-y*b;
                const d = low ? b : prevY-x*b+y*a;
                re[i] = c + (i ? x*re[i-1]-y*im[i-1] : 0);
                im[i] = d + (i ? y*re[i-1]+x*im[i-1] : 0);
                prevX = a;
                prevY = b;
            }
        }
        return Array.from(re,(v,i)=>[Math.hypot(v,im[i]),Math.atan2(im[i],v)]);
    }

    function setup(box) {
        const kind = box.dataset.kind;
        const low = kind.endsWith("lp");
        const harmonic = !basic.includes(kind);
        const audio = box.querySelector("audio");
        const title = box.previousElementSibling.textContent;
        audio.setAttribute("aria-label", title);
        const canvas = document.createElement("canvas");
        canvas.setAttribute("role","img");
        const label = document.createElement("label");
        const slider = document.createElement("input");
        Object.assign(slider,{type:"range",min:0,max:1000,value:0,step:1});
        const output = document.createElement("output");
        label.append("逐帧",slider,output);
        box.prepend(canvas,label);
        const ctx = canvas.getContext("2d");
        let u = 0;
        function draw() {
            const w = canvas.clientWidth;
            if (!w) return;
            const stack = w < 550;
            const h = stack ? 365 : 225;
            const dpr = devicePixelRatio;
            canvas.style.height = h+"px";
            canvas.width = Math.round(w*dpr);
            canvas.height = Math.round(h*dpr);
            ctx.scale(dpr,dpr);
            const style = getComputedStyle(box);
            const color = name => style.getPropertyValue("--"+name).trim();
            const ink = color("ink"), muted = color("muted"), rule = color("rule");
            const blue = color("plot-primary"), red = color("plot-secondary"), green = color("plot-tertiary");
            function line(x,y,a,b,c,width=1) {
                ctx.strokeStyle=c;
                ctx.lineWidth=width;
                ctx.beginPath();
                ctx.moveTo(x,y);
                ctx.lineTo(a,b);
                ctx.stroke();
            }
            function circle(x,y,r,c,width=1) {
                ctx.beginPath();
                ctx.arc(x,y,r,0,2*pi);
                ctx.strokeStyle=c;
                ctx.lineWidth=width;
                ctx.stroke();
            }
            function text(str,x,y,c=muted,align="center") {
                ctx.font="12px system-ui";
                ctx.fillStyle=c;
                ctx.textAlign=align;
                ctx.fillText(str,x,y);
            }
            const [r,angles] = poles(kind,u);
            const coeff = coefficients(r,angles,low);
            const cx = stack ? w/2 : 103;
            const cy = stack ? 97 : 111;
            const R = stack ? 57 : 69;
            const off = !low && r<.8;
            text("× 极点 "+angles.length,cx-42,15,blue);
            text("○ 零点 "+angles.length,cx+42,15,red);
            line(cx-1.28*R,cy,cx+1.28*R,cy,rule);
            line(cx,cy-1.28*R,cx,cy+1.28*R,rule);
            circle(cx,cy,R,muted);
            text("1",cx+R,cy+16);
            for (const angle of angles) {
                const dx = R*Math.cos(pi*angle), dy = -R*Math.sin(pi*angle);
                const x = cx+r*dx, y = cy+r*dy;
                if (!low && off && r>0) line(x,y,cx+1.25*dx,cy+1.25*dy,red);
                if (!off) circle(cx+(low?0:dx/r),cy+(low?0:dy/r),4,red,1.8);
                line(x-4,y-4,x+4,y+4,blue,2);
                line(x-4,y+4,x+4,y-4,blue,2);
            }
            text(off ? (r===0?"零点在无穷远":"零点在图外  |z| = "+(1/r).toFixed(2)):"z 平面 · 单位圆",cx,stack?187:217);
            const left = stack ? 36 : 253;
            const top = stack ? 229 : 43;
            const bottom = h-28;
            const step = (w-left-8)/32;
            const max = kind==="tlp"?2.5:1;
            const lowDb = -80, highDb = 20*Math.log10(max);
            const ampY = mag => bottom-Math.max(0,Math.min(1,(20*Math.log10(Math.max(mag,1e-4))-lowDb)/(highDb-lowDb)))*(bottom-top);
            text(harmonic?"谐波序号":"分音序号 k",left,top-26,ink,"left");
            text("柱高 · 幅度 / dB    短线 · 相位",w-8,top-26,muted,"right");
            for(let db=lowDb;db<=highDb;++db) if (db%20===0) {
                const y = ampY(10**(db/20));
                text(String(db),left-7,y+4,muted,"right");
                line(left,y,w-5,y,rule);
            }
            line(left,bottom,w-5,bottom,rule);
            coeff.forEach(([mag,phase],i)=>{
                const x=left+(i+.5)*step;
                const y=ampY(mag);
                const len=Math.min(7,.45*step);
                if (mag>1e-8) {
                    line(x,bottom,x,y,blue,Math.min(5,step*.42));
                    line(x,y,x+len*Math.cos(phase),y-len*Math.sin(phase),green,2);
                }
                if (i%4===0 || i===31) text(String(i+Number(harmonic)),x,bottom+18);
            });
            output.value = (u*(harmonic?8:1)).toFixed(3)+" s · r = "+r.toFixed(3);
            canvas.setAttribute("aria-label","零极点和分音幅度（dB 刻度），"+output.value+"，前四项幅度 "+coeff.slice(0,4).map(v=>v[0].toFixed(3)).join("、"));
        }
        let frame;
        function sync() {
            u = Math.min(1,audio.currentTime/(audio.duration || (harmonic?8:1)));
            slider.value = Math.round(1000*u);
            draw();
        }
        function tick() {
            sync();
            if (!audio.paused && !audio.ended) frame = requestAnimationFrame(tick);
        }
        slider.oninput = () => {
            audio.pause();
            u = slider.valueAsNumber/1000;
            audio.currentTime = u*(audio.duration || (harmonic?8:1));
            draw();
        };
        audio.onplay = () => {
            document.querySelectorAll("audio").forEach(other=>{if(other!==audio) other.pause()});
            cancelAnimationFrame(frame);
            tick();
        };
        audio.onpause = () => { cancelAnimationFrame(frame); sync(); };
        audio.onseeked = audio.onended = sync;
        new ResizeObserver(draw).observe(canvas);
        dark.addEventListener("change",draw);
        draw();
    }
    document.querySelectorAll(".demo").forEach(setup);
})();
