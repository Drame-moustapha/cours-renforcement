import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild, inject } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

Chart.register(...registerables);
Chart.defaults.font.family = "'Public Sans', system-ui, sans-serif";
Chart.defaults.color = '#5d7066';
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 8;
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 10;
Chart.defaults.animation = { duration: 700, easing: 'easeOutQuart' };

@Component({ selector: 'app-chart', standalone: true, template: '<canvas #c></canvas>', styles: [':host{display:block;position:relative;height:100%}'] })
export class ChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) cfg!: ChartConfiguration;
  @ViewChild('c', { static: true }) c!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart; private ro?: ResizeObserver; private host = inject(ElementRef<HTMLElement>);

  ngAfterViewInit() {
    this.chart = new Chart(this.c.nativeElement, this.cfg);
    this.ro = new ResizeObserver(() => this.chart?.resize()); this.ro.observe(this.host.nativeElement);
  }
  ngOnChanges() {
    if (!this.chart) return;
    this.chart.data = this.cfg.data;
    this.chart.options = this.cfg.options ?? {};
    this.chart.update();
  }
  ngOnDestroy() { this.ro?.disconnect(); this.chart?.destroy(); }
}
